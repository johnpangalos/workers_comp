import { expect, test, type Locator, type Page } from "@playwright/test";
import { loadFigmaExport, loadFigmaNodes } from "./figma";
import { along, linearPoints, settleTime, springAt, transitionOf, type Motion, type Spring } from "./motion";

// The Figma Tab's prototype transitions against the rendered Tab's CSS transitions: an unselected
// tab changes to its hover variant with Smart Animate on a cubic-bezier curve, and a hovered one to
// the selected variant, on click, with Smart Animate on a spring. The values come from
// figma/tabs-motion.json, written by figma/export-motion.js; the radii from figma/tabs.json.
const transitions = loadFigmaExport(new URL("../figma/tabs-motion.json", import.meta.url)).variants as Record<
  string,
  Motion
>;
const nodes = loadFigmaNodes(new URL("../figma/tabs.json", import.meta.url));

// The curve may be off the spring by a hundredth of the change, at most, anywhere along it.
const TOLERANCE = 0.01;

// A variant's tab on the figma page: the target tab in the wrapper named after the variant.
const tabOf = (page: Page, variant: string) =>
  page.locator(`[data-figma-tab="Tab/${variant}"] [role="tab"][data-figma-target]`);

/** Every corner's drawn radius (clamped to half the box), paused at every 5ms of its transition. */
async function cornersAlong(tab: Locator, ms: number) {
  return tab.evaluate((el, ms) => {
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
        Math.min(parseFloat(style[`border${corner}Radius` as "borderTopLeftRadius"]), width / 2, height / 2),
      );
      drawn.push({ t, radii });
    }
    return { count: corners.length, drawn, half: Math.min(width, height) / 2 };
  }, ms);
}

for (const [name, motion] of Object.entries(transitions)) {
  // "selected=false, state=hover, position=middle, neighbor=none -> selected=true, state=default, …"
  const [fromName, toName] = name.split(" -> ") as [string, string];
  const [from, to] = [fromName, toName].map((side) =>
    Object.fromEntries(side.split(", ").map((pair) => pair.split("="))),
  );

  test(name, async ({ page }) => {
    expect(motion.transition).toBe("SMART_ANIMATE");
    await page.goto("/tabs/figma");

    if (motion.trigger === "ON_HOVER") {
      // Default to hover: the fill changes on Figma's curve.
      expect([from!.selected, from!.state, to!.selected, to!.state]).toEqual([
        "false",
        "default",
        "false",
        "hover",
      ]);
      expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
      const tab = tabOf(page, fromName);
      await tab.hover();
      await expect(tab).toHaveAttribute("data-hovered");
      const css = await transitionOf(tab, "background-color");
      expect(css, "background-color is transitioned").not.toBeNull();
      expect.soft(css!.duration, "transition duration").toBe(`${motion.durationMs / 1000}s`);
      expect
        .soft(css!.curve, "transition curve")
        .toBe(`cubic-bezier(${(motion.easing as number[]).join(", ")})`);
      return;
    }

    // Hover to selected, on click: a spring, which springs the corners (and changes the fill with
    // them). The hovered middle tab of a list with nothing selected, which is the hover variant.
    expect(motion.trigger).toBe("ON_CLICK");
    expect([from!.selected, from!.state, to!.selected, to!.state]).toEqual([
      "false",
      "hover",
      "true",
      "default",
    ]);
    expect("spring" in motion.easing, "Figma's easing is a spring").toBe(true);
    const { spring } = motion.easing as { spring: Spring };
    const tab = tabOf(page, "selected=false, state=default, position=middle, neighbor=none");
    const tabs = page.locator(
      '[data-figma-tab="Tab/selected=false, state=default, position=middle, neighbor=none"] [role="tab"]',
    );
    await tab.hover();
    await expect(tab).toHaveAttribute("data-hovered");
    await page.mouse.down();
    await page.mouse.up();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const samples = await cornersAlong(tab, motion.durationMs);
    const neighbours = [await cornersAlong(tabs.nth(0), 0), await cornersAlong(tabs.nth(2), 0)];

    for (const property of ["border-radius", "background-color"]) {
      const css = await transitionOf(tab, property);
      expect(css, `${property} is transitioned`).not.toBeNull();
      expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
      expect.soft(css!.curve, `${property}: a linear() easing`).toMatch(/^linear\(/);
    }
    const { curve } = (await transitionOf(tab, "border-radius"))!;
    const duration = motion.durationMs / 1000;

    // The neighbours' corners tighten on the same spring: the two corners facing the selected tab.
    for (const [i, neighbour] of [tabs.nth(0), tabs.nth(2)].entries()) {
      const css = await transitionOf(neighbour, "border-radius");
      expect(css, `neighbour ${i}: border-radius is transitioned`).not.toBeNull();
      expect.soft(css!.duration, `neighbour ${i}: transition duration`).toBe(`${duration}s`);
      expect.soft(css!.curve, `neighbour ${i}: the same spring`).toBe(curve);
      expect.soft(neighbours[i]!.count, `neighbour ${i}: its two facing corners spring`).toBe(2);
    }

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

    // The corners as drawn while the selection plays: paused at every 5ms, each corner is where the
    // spring puts it between Figma's hover radius and its selected one (clamped to half the box, as
    // a browser draws it), and never 0.
    const radiusOf = (key: string) => {
      const radius = nodes[`Tab/${key}`]!.radius;
      if (typeof radius !== "number") throw new Error(`${key}'s corners differ: ${JSON.stringify(radius)}`);
      return radius;
    };
    const [rest, selected] = [radiusOf(fromName), radiusOf(toName)];
    expect(samples.count, "every corner's radius is transitioned").toBe(4);
    let off = { by: 0, at: 0, drawn: 0, expected: 0 };
    for (const { t, radii } of samples.drawn) {
      const expected = Math.min(rest + (selected - rest) * springAt(spring, t / 1000), samples.half);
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
      .toBeLessThanOrEqual(TOLERANCE * Math.abs(rest - selected) + 0.05);
  });
}

test("hovering the selected tab keeps the spring, not the hover's 150ms", async ({ page }) => {
  await page.goto("/tabs/figma");
  const tab = tabOf(page, "selected=true, state=default, position=middle, neighbor=none");
  await tab.hover();
  await expect(tab).toHaveAttribute("data-hovered");
  const css = await transitionOf(tab, "background-color");
  expect(css!.duration).toBe("0.4s");
  expect(css!.curve).toMatch(/^linear\(/);
});

test("under prefers-reduced-motion nothing is transitioned", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tabs/figma");
  const tab = tabOf(page, "selected=false, state=default, position=middle, neighbor=none");
  await expect(tab).toHaveCSS("transition-property", "none");
  await tab.hover();
  await expect(tab).toHaveAttribute("data-hovered");
  await expect(tab).toHaveCSS("transition-property", "none");
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(tab).toHaveCSS("transition-property", "none");
  const neighbour = page
    .locator(
      '[data-figma-tab="Tab/selected=false, state=default, position=middle, neighbor=none"] [role="tab"]',
    )
    .first();
  await expect(neighbour).toHaveCSS("transition-property", "none");
});
