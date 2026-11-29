import { expect, test, type Locator, type Page } from "@playwright/test";
import { loadFigmaExport, loadFigmaNodes } from "./figma";

// The Figma Select's prototype transitions against the rendered Select's CSS transitions. Each
// SelectTrigger default variant changes to its hover one with Smart Animate on a cubic-bezier
// curve; each hover variant changes to its open one on a click, and each default one to its focus
// one on the Tab key, with Smart Animate on a spring, which springs the corners from the pill to
// radius/2xl; a SelectOption's default changes to highlighted on a
// cubic-bezier curve. The values come from figma/select-motion.json and
// figma/select-option-motion.json, written by figma/export-motion.js. The helpers are the ones
// tests/button.motion.spec.ts checks the Button's spring with.
type Spring = { mass: number; stiffness: number; damping: number };
type Motion = {
  trigger: string;
  transition: string;
  durationMs: number;
  easing: number[] | { spring: Spring };
};
const triggerTransitions = loadFigmaExport(new URL("../figma/select-motion.json", import.meta.url))
  .variants as Record<string, Motion>;
const optionTransitions = loadFigmaExport(new URL("../figma/select-option-motion.json", import.meta.url))
  .variants as Record<string, Motion>;
const nodes = loadFigmaNodes(new URL("../figma/select.json", import.meta.url));

/**
 * Where a spring released from 0 is at `t` seconds, heading for 1: the analytic solution of
 * m·x'' + c·x' + k·(x - 1) = 0 with x(0) = 0 and x'(0) = 0, in each damping regime.
 */
function springAt({ mass, stiffness, damping }: Spring, t: number) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const root = w0 * Math.sqrt(zeta * zeta - 1);
  const [r1, r2] = [-zeta * w0 + root, -zeta * w0 - root];
  return 1 - (r1 * Math.exp(r2 * t) - r2 * Math.exp(r1 * t)) / (r1 - r2);
}

/** The time after which the spring stays within `tolerance` of rest, in seconds (to 0.1ms). */
function settleTime(spring: Spring, tolerance: number) {
  let settled = 0;
  for (let t = 0; t < 10; t += 0.0001) if (Math.abs(springAt(spring, t) - 1) > tolerance) settled = t;
  return settled;
}

/**
 * A CSS `linear()` easing as [input progress, output] points, both 0–1. A stop's missing position
 * is filled in as CSS does: the first is 0, the last 1, and a run between two known ones is spread
 * evenly. (A stop with two positions is two points.)
 */
function linearPoints(easing: string): [number, number][] {
  const stops = easing
    .replace(/^linear\((.*)\)$/s, "$1")
    .split(",")
    .flatMap((stop) => {
      const [value, ...positions] = stop.trim().split(/\s+/);
      if (positions.length === 0) return [[null, Number(value)] as [number | null, number]];
      return positions.map((p) => [parseFloat(p) / 100, Number(value)] as [number | null, number]);
    });
  stops[0]![0] ??= 0;
  stops.at(-1)![0] ??= 1;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i]![0] !== null) {
      stops[i]![0] = Math.max(stops[i]![0]!, stops[i - 1]![0]!);
      continue;
    }
    let next = i;
    while (stops[next]![0] === null) next++;
    const [from, to] = [stops[i - 1]![0]!, stops[next]![0]!];
    for (let j = i; j < next; j++) stops[j]![0] = from + ((to - from) * (j - i + 1)) / (next - i + 1);
  }
  return stops as [number, number][];
}

/** The output of piecewise-linear points at input progress `p`. */
function along(points: [number, number][], p: number) {
  let i = points.findIndex(([x]) => x >= p);
  if (i <= 0) i = 1;
  const [[x0, y0], [x1, y1]] = [points[i - 1]!, points[i]!];
  if (x1 === x0) return y1;
  return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0);
}

/** The duration and curve the element's CSS transitions `property` with, or null when it doesn't. */
async function transitionOf(element: Locator, property: string) {
  return element.evaluate((el, property) => {
    const style = getComputedStyle(el);
    const list = (value: string) => value.split(/,(?![^(]*\))/).map((part) => part.trim());
    const properties = list(style.transitionProperty);
    let i = properties.indexOf(property);
    if (i === -1) i = properties.indexOf("all");
    if (i === -1) return null;
    const durations = list(style.transitionDuration);
    const curves = list(style.transitionTimingFunction);
    return { duration: durations[i % durations.length]!, curve: curves[i % curves.length]! };
  }, property);
}

// The curve may be off the spring by a hundredth of the change, at most, anywhere along it.
const TOLERANCE = 0.01;

/** Each side of "state=hover, invalid=false -> state=open, invalid=false" as its properties. */
const sidesOf = (name: string) =>
  name.split(" -> ").map((side) => Object.fromEntries(side.split(", ").map((pair) => pair.split("="))));

/** Checks that each property is transitioned over Figma's duration on Figma's cubic-bezier curve. */
async function expectCurve(element: Locator, motion: Motion, properties: string[]) {
  expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
  for (const property of properties) {
    const css = await transitionOf(element, property);
    expect(css, `${property} is transitioned`).not.toBeNull();
    expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
    expect
      .soft(css!.curve, `${property}: transition curve`)
      .toBe(`cubic-bezier(${(motion.easing as number[]).join(", ")})`);
  }
}

const triggerIn = (page: Page, wrapper: string) =>
  page.locator(`[data-figma-trigger="${wrapper}"]`).getByRole("button");

for (const [name, motion] of Object.entries(triggerTransitions)) {
  const [from, to] = sidesOf(name);

  test(`SelectTrigger: ${name}`, async ({ page }) => {
    expect(motion.transition).toBe("SMART_ANIMATE");
    expect(from!.invalid).toBe(to!.invalid);
    await page.goto("/select/figma");
    // The trigger in the Figma state the transition starts from, on the figma page.
    const trigger = triggerIn(page, `${from!.state}-${from!.invalid}`);

    if (motion.trigger === "ON_HOVER") {
      // Default to hover: the fill and the border fade on Figma's curve.
      expect([from!.state, to!.state]).toEqual(["default", "hover"]);
      await trigger.hover();
      await expect(trigger).toHaveAttribute("data-hovered");
      await expectCurve(trigger, motion, ["background-color", "border-color"]);
      return;
    }

    // Hover to open, on a click, and default to focus, on the Tab key: a spring, which springs the
    // corners (and changes the colours with them).
    expect("spring" in motion.easing, "Figma's easing is a spring").toBe(true);
    const { spring } = motion.easing as { spring: Spring };
    if (motion.trigger === "ON_KEY_DOWN") {
      expect([from!.state, to!.state]).toEqual(["default", "focus"]);
      await page.keyboard.press("Tab"); // keyboard focus, so the trigger is focus-visible
      await trigger.focus();
      await expect(trigger).toHaveAttribute("data-focus-visible");
    } else {
      expect(motion.trigger).toBe("ON_CLICK");
      expect([from!.state, to!.state]).toEqual(["hover", "open"]);
      await trigger.hover();
      await expect(trigger).toHaveAttribute("data-hovered");
      await trigger.click();
      await expect(trigger).toHaveAttribute("data-open");
    }
    for (const property of ["border-radius", "background-color", "border-color"]) {
      const css = await transitionOf(trigger, property);
      expect(css, `${property} is transitioned`).not.toBeNull();
      expect.soft(css!.duration, `${property}: transition duration`).toBe(`${motion.durationMs / 1000}s`);
      expect.soft(css!.curve, `${property}: a linear() easing`).toMatch(/^linear\(/);
    }
    const { curve } = (await transitionOf(trigger, "border-radius"))!;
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

    // The duration against the spring's settle time.
    const settled = settleTime(spring, TOLERANCE);
    expect
      .soft(duration, `the spring settles within ${TOLERANCE} of rest at ${(settled * 1000).toFixed(1)}ms`)
      .toBeGreaterThanOrEqual(settled);

    // The corners as drawn while the opening plays: paused at every 5ms, each corner is where the
    // spring puts it between the radius it starts from and the squarer one (clamped to half the box, as a
    // browser draws it), and never 0.
    const radiusOf = (key: string) => {
      const radius = nodes[key]!.radius;
      if (typeof radius !== "number") throw new Error(`${key}'s corners differ: ${JSON.stringify(radius)}`);
      return radius;
    };
    const [fromKey, toKey] = name.split(" -> ").map((side) => `SelectTrigger/${side}`);
    const rest = radiusOf(fromKey!);
    const open = radiusOf(toKey!);
    expect(rest, "the corners change").not.toBe(open);
    const samples = await trigger.evaluate((el, ms) => {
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
      const expected = Math.min(rest + (open - rest) * springAt(spring, t / 1000), samples.half);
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
      .toBeLessThanOrEqual(TOLERANCE * Math.abs(rest - open) + 0.05);
  });
}

for (const [name, motion] of Object.entries(optionTransitions)) {
  test(`SelectOption: ${name}`, async ({ page }) => {
    expect(motion.transition).toBe("SMART_ANIMATE");
    expect(motion.trigger).toBe("ON_HOVER");
    expect(name).toBe("state=default -> state=highlighted");
    await page.goto("/select/figma");
    await page.locator('[data-figma="options"]').getByRole("button").click();
    // Pointing at an option highlights it: its fill and text colour fade on Figma's curve.
    const option = page.getByRole("listbox").locator('[data-value="highlighted"]');
    await option.hover();
    await expect(option).toHaveAttribute("data-highlighted");
    await expectCurve(option, motion, ["background-color", "color"]);
  });
}

test("under prefers-reduced-motion nothing is transitioned", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/select/figma");
  const trigger = triggerIn(page, "hover-false");
  await expect(trigger).toHaveCSS("transition-property", "none");
  await trigger.hover();
  await expect(trigger).toHaveAttribute("data-hovered");
  await expect(trigger).toHaveCSS("transition-property", "none");
  await trigger.click();
  await expect(trigger).toHaveAttribute("data-open");
  await expect(trigger).toHaveCSS("transition-property", "none");
  const option = page.getByRole("listbox").getByRole("option", { name: "Upper back" });
  await option.hover();
  await expect(option).toHaveAttribute("data-highlighted");
  await expect(option).toHaveCSS("transition-property", "none");
});

test("focus by keyboard takes the squarer shape on the spring, and closing goes back on the fade", async ({
  page,
}) => {
  await page.goto("/select/figma");
  const trigger = triggerIn(page, "focus-false");
  await page.keyboard.press("Tab");
  await trigger.focus();
  await expect(trigger).toHaveAttribute("data-focus-visible");
  const css = await transitionOf(trigger, "border-radius");
  expect.soft(css!.duration).toBe("0.4s");
  expect.soft(css!.curve).toMatch(/^linear\(/);
  await trigger.blur();
  await expect(trigger).not.toHaveAttribute("data-focus-visible");
  const back = await transitionOf(trigger, "border-radius");
  expect.soft(back!.duration).toBe("0.15s");
  expect.soft(back!.curve).toBe("cubic-bezier(0.4, 0, 0.2, 1)");
});
