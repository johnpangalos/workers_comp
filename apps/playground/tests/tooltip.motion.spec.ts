import { expect, test } from "@playwright/test";
import { loadFigmaNodes } from "./figma";

// The Figma Tooltip's prototype transition against the rendered tip's CSS transition: the tip
// fades from open=false (opacity 0) to open=true over Smart Animate, and the opacity must animate
// with the same duration and curve, from nothing, when the tip is opened.
// The values come from figma/tooltip-motion.json, written by figma/export-motion.js.
type Motion = { trigger: string; transition: string; durationMs: number; easing: number[] | string };
const transitions = loadFigmaNodes(
  new URL("../figma/tooltip-motion.json", import.meta.url),
) as unknown as Record<string, Motion>;

for (const [name, motion] of Object.entries(transitions)) {
  test(name, async ({ page }) => {
    expect(motion.trigger).toBe("ON_HOVER");
    expect(motion.transition).toBe("SMART_ANIMATE");
    expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
    const curve = `cubic-bezier(${(motion.easing as number[]).join(", ")})`;

    await page.goto("/tooltip/figma");
    await page.locator(`[data-figma-tooltip="open"] button`).hover();
    const tip = page.getByRole("tooltip").first();
    await expect(tip).toBeVisible();
    const css = await tip.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        property: style.transitionProperty,
        duration: style.transitionDuration,
        timing: style.transitionTimingFunction,
        behavior: style.transitionBehavior,
      };
    });
    // `transition-all` covers the opacity (and, with `allow-discrete`, the display it comes from).
    expect.soft(css.property.split(", "), "transitioned properties").toContain("all");
    expect.soft(css.behavior, "transition behaviour").toBe("allow-discrete");
    expect.soft(css.duration, "transition duration").toBe(`${motion.durationMs / 1000}s`);
    expect.soft(css.timing, "transition curve").toBe(curve);
  });
}

test("the tip fades in from opacity 0 when it opens, then settles at 1", async ({ page }) => {
  await page.goto("/tooltip/figma");
  const trigger = page.locator(`[data-figma-tooltip="open"] button`);
  await trigger.hover();
  const tip = page.getByRole("tooltip").first();
  await expect(tip).toBeVisible();
  // Read straight away, the fade has begun: the opacity is below 1 while it runs…
  const early = await tip.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(early, "the opacity just after it opens").toBeLessThan(1);
  // …and it ends at 1 once the 150ms are over.
  await expect.poll(() => tip.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
});

test("the tip's opening animation starts at opacity 0 (the starting style)", async ({ page }) => {
  await page.goto("/tooltip/figma");
  // Slow every animation to 1/20th, so that the first moments of the fade can be read.
  const client = await page.context().newCDPSession(page);
  await client.send("Animation.enable");
  await client.send("Animation.setPlaybackRate", { playbackRate: 0.05 });
  await page.locator(`[data-figma-tooltip="open"] button`).hover();
  const tip = page.getByRole("tooltip").first();
  await expect(tip).toBeVisible();
  const first = await tip.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(first, "the opacity just after it is shown").toBeLessThan(0.5);
  await expect
    .poll(() => tip.evaluate((el) => parseFloat(getComputedStyle(el).opacity)))
    .toBeGreaterThan(first);
  await expect.poll(() => tip.evaluate((el) => getComputedStyle(el).opacity), { timeout: 10000 }).toBe("1");
});

test("with prefers-reduced-motion: reduce, the tip doesn't transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tooltip/figma");
  await page.locator(`[data-figma-tooltip="open"] button`).hover();
  const tip = page.getByRole("tooltip").first();
  await expect(tip).toBeVisible();
  const css = await tip.evaluate((el) => {
    const style = getComputedStyle(el);
    return { property: style.transitionProperty };
  });
  expect(css.property).toBe("none");
});
