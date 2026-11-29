import { expect, test, type Locator, type Page } from "@playwright/test";
import { loadFigmaExport, loadFigmaNodes } from "./figma";
import { along, linearPoints, settleTime, springAt, transitionOf, type Spring } from "./spring";

// The Figma TextField's and TextArea's prototype transitions against the rendered fields' CSS
// transitions. Each default variant changes to its hover one with Smart Animate on a cubic-bezier
// curve, and each hover variant to its focus one, on a click, with Smart Animate on a spring that
// tightens the corners. The values come from figma/text-field-motion.json and
// figma/text-area-motion.json, written by figma/export-motion.js.
type Motion = {
  trigger: string;
  transition: string;
  durationMs: number;
  easing: number[] | { spring: Spring };
};

const fields = [
  {
    name: "text-field",
    // The control in the playground wrapper for "state=hover, invalid=true" ("hover-true").
    control: (page: Page, wrapper: string) => page.locator(`[data-figma-field="${wrapper}"] input`),
  },
  {
    name: "text-area",
    control: (page: Page, wrapper: string) => page.locator(`[data-figma="${wrapper}"] textarea`),
  },
];

// The curve may be off the spring by a hundredth of the change, at most, anywhere along it.
const TOLERANCE = 0.01;

for (const field of fields) {
  const transitions = loadFigmaExport(new URL(`../figma/${field.name}-motion.json`, import.meta.url))
    .variants as Record<string, Motion>;
  const nodes = loadFigmaNodes(new URL(`../figma/${field.name}.json`, import.meta.url));
  /** The radius of the control (the child with a stroke) in the variant named `variant`. */
  const radiusOf = (variant: string) => {
    const controls = Object.entries(nodes).filter(
      ([key, node]) => key.startsWith(`${variant} > `) && node.stroke,
    );
    expect(controls, `${variant} has one control`).toHaveLength(1);
    const radius = controls[0]![1].radius;
    if (typeof radius !== "number") throw new Error(`${variant}'s corners differ: ${JSON.stringify(radius)}`);
    return radius;
  };

  for (const [name, motion] of Object.entries(transitions)) {
    // "state=default, invalid=false -> state=hover, invalid=false"
    const [from, to] = name
      .split(" -> ")
      .map((side) => Object.fromEntries(side.split(", ").map((pair) => pair.split("="))));

    test(`${field.name}: ${name}`, async ({ page }) => {
      expect(motion.transition).toBe("SMART_ANIMATE");
      expect(from!.invalid).toBe(to!.invalid);
      await page.goto(`/${field.name}/figma`);
      const control: Locator = field.control(page, `${from!.state}-${from!.invalid}`);

      if (motion.trigger === "ON_HOVER") {
        // Default to hover: the fill and border fade on Figma's curve.
        expect([from!.state, to!.state]).toEqual(["default", "hover"]);
        expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
        await control.hover();
        await expect(control).toHaveAttribute("data-hovered");
        for (const property of ["background-color", "border-color"]) {
          const css = await transitionOf(control, property);
          expect(css, `${property} is transitioned`).not.toBeNull();
          expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
          expect
            .soft(css!.curve, `${property}: transition curve`)
            .toBe(`cubic-bezier(${(motion.easing as number[]).join(", ")})`);
        }
        return;
      }

      // Hover to focus, on a click: a spring, which tightens the corners.
      expect(motion.trigger).toBe("ON_CLICK");
      expect([from!.state, to!.state]).toEqual(["hover", "focus"]);
      expect("spring" in motion.easing, "Figma's easing is a spring").toBe(true);
      const { spring } = motion.easing as { spring: Spring };
      await control.hover();
      await control.click();
      await expect(control).toHaveAttribute("data-focus-visible");
      for (const property of ["border-radius", "background-color"]) {
        const css = await transitionOf(control, property);
        expect(css, `${property} is transitioned`).not.toBeNull();
        expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
        expect.soft(css!.curve, `${property}: a linear() easing`).toMatch(/^linear\(/);
      }
      const { curve } = (await transitionOf(control, "border-radius"))!;
      const duration = motion.durationMs / 1000;

      // The curve against the spring, recomputed from Figma's mass, stiffness and damping.
      const points = linearPoints(curve);
      expect.soft(points[0], "starts at rest").toEqual([0, 0]);
      expect.soft(points.at(-1), "ends at rest").toEqual([1, 1]);
      let worst = { error: 0, at: 0 };
      for (let p = 0; p <= 1; p += 0.0005) {
        const error = Math.abs(along(points, p) - springAt(spring, p * duration));
        if (error > worst.error) worst = { error, at: p };
      }
      expect
        .soft(
          worst.error,
          `the curve is ${worst.error.toFixed(4)} off the spring at ${(worst.at * 100).toFixed(2)}%`,
        )
        .toBeLessThanOrEqual(TOLERANCE);
      const settled = settleTime(spring, TOLERANCE);
      expect
        .soft(duration, `the spring settles within ${TOLERANCE} of rest at ${(settled * 1000).toFixed(1)}ms`)
        .toBeGreaterThanOrEqual(settled);

      // The corners as drawn while the spring plays: paused at every 5ms, each corner is where the
      // spring puts it between Figma's hover radius and its focus one (clamped to half the box).
      const rest = radiusOf(name.split(" -> ")[0]!);
      const focused = radiusOf(name.split(" -> ")[1]!);
      expect(focused, "the corners tighten on focus").toBeLessThan(rest);
      const samples = await control.evaluate((el, ms) => {
        const corners = el
          .getAnimations()
          .filter((a) => /^border-.*-radius$/.test((a as CSSTransition).transitionProperty));
        corners.forEach((a) => a.pause());
        const { width, height } = el.getBoundingClientRect();
        const drawn = [] as { t: number; radii: number[] }[];
        for (let t = 0; t <= ms; t += 5) {
          corners.forEach((a) => (a.currentTime = t));
          const style = getComputedStyle(el);
          const radii = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((corner) =>
            Math.min(
              parseFloat(style[`border${corner}Radius` as "borderTopLeftRadius"]),
              width / 2,
              height / 2,
            ),
          );
          drawn.push({ t, radii });
        }
        return { count: corners.length, drawn, half: Math.min(width, height) / 2 };
      }, motion.durationMs);
      expect(samples.count, "every corner's radius is transitioned").toBe(4);
      let off = { by: 0, at: 0, drawn: 0, expected: 0 };
      for (const { t, radii } of samples.drawn) {
        const expected = Math.min(rest + (focused - rest) * springAt(spring, t / 1000), samples.half);
        for (const radius of radii) {
          expect.soft(radius, `a corner is ${radius}px at ${t}ms`).toBeGreaterThan(0);
          const by = Math.abs(radius - expected);
          if (by > off.by) off = { by, at: t, drawn: radius, expected };
        }
      }
      expect
        .soft(
          off.by,
          `at ${off.at}ms a corner is drawn ${off.drawn.toFixed(2)}px, the spring puts it at ${off.expected.toFixed(2)}px`,
        )
        .toBeLessThanOrEqual(TOLERANCE * Math.abs(rest - focused) + 0.05);
    });
  }

  test(`${field.name}: under prefers-reduced-motion nothing is transitioned`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/${field.name}/figma`);
    const control = field.control(page, "default-false");
    await expect(control).toHaveCSS("transition-property", "none");
    await control.hover();
    await control.click();
    await expect(control).toHaveAttribute("data-focus-visible");
    await expect(control).toHaveCSS("transition-property", "none");
  });

  test(`${field.name}: the focused shape goes back when focus leaves`, async ({ page }) => {
    await page.goto(`/${field.name}/figma`);
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    const control = field.control(page, "default-false");
    const radius = () => control.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
    await control.click();
    await expect(control).toHaveAttribute("data-focus-visible");
    expect(await radius()).toBe(radiusOf("state=focus, invalid=false"));
    await control.blur();
    await expect(control).not.toHaveAttribute("data-focus-visible");
    expect(await radius()).toBe(radiusOf("state=default, invalid=false"));
  });

  test(`${field.name}: a disabled field never takes the focused shape`, async ({ page }) => {
    await page.goto(`/${field.name}/figma`);
    const control = field.control(page, "disabled-false");
    await expect(control).toBeDisabled();
    await control.click({ force: true });
    await expect(control).not.toHaveAttribute("data-focus-visible");
    expect(await control.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBe(
      radiusOf("state=disabled, invalid=false"),
    );
  });
}
