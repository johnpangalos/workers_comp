import { expect, test, type Locator } from "@playwright/test";
import { loadFigmaExport } from "./figma";

// The Figma Button's press against the rendered Button's. In Figma each pressed variant's "press"
// layer, the shape behind the label, has SCALE_XY keyframes: from 1 to 0.94 and back, each half on
// a cubic-bezier curve, looping while the button is held. The values come from
// figma/button-motion.json, written by figma/export-motion.js. The Button draws that layer as the
// span behind its label, with a CSS animation (`animate-breathe`), sampled here against Figma's.
type Keyframe = { ms: number; value: number; easing?: [number, number, number, number] };
type Track = { track: string; keyframes: Keyframe[] };
const tracks = loadFigmaExport(new URL("../figma/button-motion.json", import.meta.url)).variants as Record<
  string,
  Track
>;

/** A CSS cubic-bezier easing at input progress `p`: solves the curve's x for `p`, returns its y. */
function bezier([x1, y1, x2, y2]: [number, number, number, number], p: number) {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < p) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
}

/** Where Figma's keyframes put the value at `ms`, the track looping over its last keyframe's time. */
function figmaAt(keyframes: Keyframe[], ms: number) {
  const period = keyframes.at(-1)!.ms;
  const t = ms % period;
  const i = Math.max(
    1,
    keyframes.findIndex((keyframe) => keyframe.ms >= t),
  );
  const [from, to] = [keyframes[i - 1]!, keyframes[i]!];
  const p = (t - from.ms) / (to.ms - from.ms);
  return from.value + (to.value - from.value) * bezier(to.easing!, p);
}

/** The press shape's scale, paused at each `step` ms over `ms`, from the animation on it. */
async function sampled(shape: Locator, ms: number, step: number) {
  return shape.evaluate(
    (el, [ms, step]) => {
      const animations = el.getAnimations();
      animations.forEach((animation) => animation.pause());
      const samples = [] as { t: number; scale: number }[];
      for (let t = 0; t <= ms; t += step) {
        animations.forEach((animation) => (animation.currentTime = t));
        const scale = getComputedStyle(el).scale;
        samples.push({ t, scale: Number(scale.split(" ")[0]) });
      }
      const timing = animations[0]?.effect?.getComputedTiming();
      return { count: animations.length, samples, iterations: timing?.iterations ?? null };
    },
    [ms, step] as const,
  );
}

// The scale may be off Figma's by a thousandth, at most, anywhere along it.
const TOLERANCE = 0.001;

for (const [name, track] of Object.entries(tracks)) {
  // "variant=filled, state=active > press"
  const [variantName, layer] = name.split(" > ");
  const { variant, state } = Object.fromEntries(variantName!.split(", ").map((pair) => pair.split("=")));

  test(name, async ({ page }) => {
    expect(track.track).toBe("SCALE_XY");
    expect(state).toBe("active");
    expect(layer).toBe("press");
    await page.goto("/button/figma");
    const button = page.locator(`button[data-variant="${variant}"]`).first();
    const shape = button.locator("> span[aria-hidden]");

    await button.hover();
    await page.mouse.down();
    await expect(button).toHaveAttribute("data-pressed");
    await expect(shape).toBeVisible();

    // Two loops, every 5ms, against Figma's keyframes.
    const period = track.keyframes.at(-1)!.ms;
    const { count, samples, iterations } = await sampled(shape, 2 * period, 5);
    expect(count, "the press shape has one animation").toBe(1);
    expect(iterations, "it loops while the button is held").toBe(Infinity);
    let worst = { by: 0, at: 0, drawn: 0, expected: 0 };
    for (const { t, scale } of samples) {
      const expected = figmaAt(track.keyframes, t);
      const by = Math.abs(scale - expected);
      if (by > worst.by) worst = { by, at: t, drawn: scale, expected };
    }
    expect
      .soft(
        worst.by,
        `at ${worst.at}ms the shape is at scale ${worst.drawn.toFixed(4)}, Figma's keyframes put it at ${worst.expected.toFixed(4)}`,
      )
      .toBeLessThanOrEqual(TOLERANCE);

    // It only shrinks, so nothing is drawn outside the button.
    expect(Math.max(...samples.map(({ scale }) => scale))).toBeLessThanOrEqual(1);
    await page.mouse.up();
  });
}

test("the label stays still while the press shape breathes", async ({ page }) => {
  await page.goto("/button/figma");
  const button = page.locator('button[data-variant="filled"]').first();
  const label = () =>
    button.evaluate((el) => {
      // The label's text, not the press shape beside it.
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode()!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const { left, top } = range.getBoundingClientRect();
      return { left, top };
    });
  const before = await label();
  await button.hover();
  await page.mouse.down();
  await expect(button).toHaveAttribute("data-pressed");
  for (const ms of [0, 300, 600, 900]) {
    await button.locator("> span[aria-hidden]").evaluate((el, ms) => {
      el.getAnimations().forEach((animation) => {
        animation.pause();
        animation.currentTime = ms;
      });
    }, ms);
    expect(await label(), `the label at ${ms}ms`).toEqual(before);
  }
  await page.mouse.up();
});

test("under prefers-reduced-motion the press shape holds at 0.96", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/button/figma");
  const button = page.locator('button[data-variant="filled"]').first();
  const shape = button.locator("> span[aria-hidden]");
  await button.hover();
  await page.mouse.down();
  await expect(button).toHaveAttribute("data-pressed");
  expect(await shape.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(shape).toHaveCSS("scale", "0.96");
  await page.mouse.up();
});

test("nothing transitions: on release the button's own look comes back at once", async ({ page }) => {
  await page.goto("/button/figma");
  const button = page.locator('button[data-variant="filled"]').first();
  const shape = button.locator("> span[aria-hidden]");
  await expect(button).toHaveCSS("transition-duration", "0s");

  await button.hover();
  await page.mouse.down();
  await expect(button).toHaveAttribute("data-pressed");
  await expect(shape).toBeVisible();
  await page.mouse.up();
  await expect(button).not.toHaveAttribute("data-pressed");
  await expect(shape).toBeHidden();
  expect(await button.evaluate((el) => el.getAnimations().length)).toBe(0);

  // A press dragged off the button and released elsewhere.
  await page.mouse.down();
  await expect(button).toHaveAttribute("data-pressed");
  await page.mouse.move(2000, 2000);
  await page.mouse.up();
  await expect(button).not.toHaveAttribute("data-pressed");
  await expect(shape).toBeHidden();

  // Held Space, as a keyboard press.
  await button.focus();
  await page.keyboard.down(" ");
  await expect(button).toHaveAttribute("data-pressed");
  await expect(shape).toBeVisible();
  await page.keyboard.up(" ");
  await expect(shape).toBeHidden();
});

test("a disabled button never shows the press shape", async ({ page }) => {
  await page.goto("/button/figma");
  const button = page.locator('button[data-variant="filled"]').nth(1);
  await expect(button).toBeDisabled();
  await button.hover({ force: true });
  await page.mouse.down();
  await expect(button).not.toHaveAttribute("data-pressed");
  await expect(button.locator("> span[aria-hidden]")).toBeHidden();
  await page.mouse.up();
});

test("a touch press selects nothing and draws no tap highlight or callout", async ({ page }) => {
  await page.goto("/button/figma");
  const button = page.locator('button[data-variant="filled"]').first();
  await expect(button).toHaveCSS("user-select", "none");
  await expect(button).toHaveCSS("-webkit-tap-highlight-color", "rgba(0, 0, 0, 0)");
  // Chromium has no long-press callout and drops the property, so it can't be read back from the
  // element or from the CSSOM: check the Button's stylesheet declares it, as iOS reads it, in the
  // text of every stylesheet the page loaded (linked files in the build, `<style>` tags in dev).
  const css = await page.evaluate(async () => {
    const sheets = [...document.styleSheets].map(async (sheet) => {
      if (sheet.href) return (await fetch(sheet.href)).text();
      return sheet.ownerNode?.textContent ?? "";
    });
    return (await Promise.all(sheets)).join("\n");
  });
  expect(css).toMatch(/-webkit-touch-callout:\s*none/);
});
