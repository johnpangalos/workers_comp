import { expect, test } from "@playwright/test";
import { loadFigmaExport, loadFigmaNodes } from "./figma";
import { along, linearPoints, settleTime, springAt, transitionOf, type Spring } from "./spring";

// The Figma Chip's prototype transitions against the rendered Chip's CSS transitions. Each
// default variant changes to its hover one with Smart Animate on a cubic-bezier curve, and each
// hover variant to its pressed one with Smart Animate on a spring. The values come from
// figma/chip-motion.json, written by figma/export-motion.js.
type Motion = {
  trigger: string;
  transition: string;
  durationMs: number;
  easing: number[] | { spring: Spring };
};
const transitions = loadFigmaExport(new URL("../figma/chip-motion.json", import.meta.url)).variants as Record<
  string,
  Motion
>;
const nodes = loadFigmaNodes(new URL("../figma/chip.json", import.meta.url));

// The wrapper on the figma page that holds the chip with these properties: "plain",
// "muted-current", and so on.
const wrapperOf = ({ muted, current }: Record<string, string>) =>
  [muted === "true" && "muted", current === "true" && "current"].filter(Boolean).join("-") || "plain";

// The curve may be off the spring by a hundredth of the change, at most, anywhere along it.
const TOLERANCE = 0.01;

for (const [name, motion] of Object.entries(transitions)) {
  // "muted=false, current=true, state=hover -> muted=false, current=true, state=pressed"
  const [from, to] = name
    .split(" -> ")
    .map((side) => Object.fromEntries(side.split(", ").map((pair) => pair.split("="))));

  test(name, async ({ page }) => {
    expect(motion.transition).toBe("SMART_ANIMATE");
    await page.goto("/chip/figma");
    const chip = page.locator(`[data-figma-chip="${wrapperOf(from!)}"] > a`);

    if (motion.trigger === "ON_HOVER") {
      // Default to hover: the fill changes on Figma's curve.
      expect([from!.state, to!.state]).toEqual(["default", "hover"]);
      expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
      await chip.hover();
      await expect(chip).toHaveAttribute("data-hovered");
      const css = await transitionOf(chip, "background-color");
      expect(css, "background-color is transitioned").not.toBeNull();
      expect.soft(css!.duration, "transition duration").toBe(`${motion.durationMs / 1000}s`);
      expect
        .soft(css!.curve, "transition curve")
        .toBe(`cubic-bezier(${(motion.easing as number[]).join(", ")})`);
      return;
    }

    // Hover to pressed: a spring, which springs the corners (and changes the fill with them).
    expect(motion.trigger).toBe("ON_PRESS");
    expect([from!.state, to!.state]).toEqual(["hover", "pressed"]);
    expect("spring" in motion.easing, "Figma's easing is a spring").toBe(true);
    const { spring } = motion.easing as { spring: Spring };
    await chip.hover();
    await page.mouse.down();
    await expect(chip).toHaveAttribute("data-pressed");
    for (const property of ["border-radius", "background-color"]) {
      const css = await transitionOf(chip, property);
      expect(css, `${property} is transitioned`).not.toBeNull();
      expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
      expect.soft(css!.curve, `${property}: a linear() easing`).toMatch(/^linear\(/);
    }
    const { curve } = (await transitionOf(chip, "border-radius"))!;
    const duration = motion.durationMs / 1000;

    // The curve against the spring, recomputed from Figma's mass, stiffness and damping: at each
    // of its points, and everywhere between them, within the tolerance.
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

    // The duration against the spring's settle time: by the end the spring is within the
    // tolerance of rest and stays there, so the curve can stop at 1 without a visible jump.
    const settled = settleTime(spring, TOLERANCE);
    expect
      .soft(duration, `the spring settles within ${TOLERANCE} of rest at ${(settled * 1000).toFixed(1)}ms`)
      .toBeGreaterThanOrEqual(settled);

    // The corners as drawn while the press plays: paused at every 5ms, each corner is where the
    // spring puts it between Figma's hover radius and its pressed one (clamped to half the box, as
    // a browser draws it), and never 0.
    // The Chip's corners are all the same, so each variant has one radius for them.
    const radiusOf = (key: string) => {
      const radius = nodes[key]!.radius;
      if (typeof radius !== "number") throw new Error(`${key}'s corners differ: ${JSON.stringify(radius)}`);
      return radius;
    };
    const rest = radiusOf(name.split(" -> ")[0]!);
    const pressed = radiusOf(name.split(" -> ")[1]!);
    const samples = await chip.evaluate((el, ms) => {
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
      const expected = Math.min(rest + (pressed - rest) * springAt(spring, t / 1000), samples.half);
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
      .toBeLessThanOrEqual(TOLERANCE * Math.abs(rest - pressed) + 0.05);
    await page.mouse.up();
  });
}

test("under prefers-reduced-motion nothing is transitioned", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/chip/figma");
  for (const wrapper of ["plain", "current", "muted", "muted-current"]) {
    const chip = page.locator(`[data-figma-chip="${wrapper}"] > a`);
    await expect(chip).toHaveCSS("transition-property", "none");
    await chip.hover();
    await page.mouse.down();
    await expect(chip).toHaveAttribute("data-pressed");
    await expect(chip).toHaveCSS("transition-property", "none");
    await page.mouse.up();
  }
});

for (const [wrapper, rest, pressed] of [
  ["plain", 16, 8],
  ["current", 8, 6],
] as const) {
  test(`the ${wrapper} chip's pressed shape goes back when released, also outside the chip`, async ({
    page,
  }) => {
    await page.goto("/chip/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    const chip = page.locator(`[data-figma-chip="${wrapper}"] > a`);
    const radius = () => chip.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

    expect(await radius()).toBe(rest);
    await chip.hover();
    await page.mouse.down();
    await expect(chip).toHaveAttribute("data-pressed");
    expect(await radius()).toBe(pressed);
    await page.mouse.up();
    await expect(chip).not.toHaveAttribute("data-pressed");
    expect(await radius()).toBe(rest);

    // A press dragged off the chip and released elsewhere.
    await chip.hover();
    await page.mouse.down();
    await expect(chip).toHaveAttribute("data-pressed");
    await page.mouse.move(2000, 2000);
    await page.mouse.up();
    await expect(chip).not.toHaveAttribute("data-pressed");
    expect(await radius()).toBe(rest);

    // Held Enter, as a keyboard press. The chip's link points at #chip, so the release navigates
    // in-page only.
    await chip.focus();
    await page.keyboard.down("Enter");
    await expect(chip).toHaveAttribute("data-pressed");
    expect(await radius()).toBe(pressed);
    await page.keyboard.up("Enter");
    await expect(chip).not.toHaveAttribute("data-pressed");
    expect(await radius()).toBe(rest);

    // Held Space doesn't press a link.
    await page.keyboard.down(" ");
    await expect(chip).not.toHaveAttribute("data-pressed");
    expect(await radius()).toBe(rest);
    await page.keyboard.up(" ");
  });
}
