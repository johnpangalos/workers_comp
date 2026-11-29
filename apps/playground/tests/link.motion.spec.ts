import { expect, test } from "@playwright/test";
import { loadFigmaNodes } from "./figma";

// The Figma Link's prototype transitions against the rendered Link's CSS transitions: each default
// variant changes to its hover one with Smart Animate, and the fill and the label's colour that
// change must animate with the same duration and curve.
// The values come from figma/link-motion.json, written by figma/export-motion.js.
type Motion = { trigger: string; transition: string; durationMs: number; easing: number[] | string };
const transitions = loadFigmaNodes(
  new URL("../figma/link-motion.json", import.meta.url),
) as unknown as Record<string, Motion>;

for (const [name, motion] of Object.entries(transitions)) {
  // "external=true, state=default -> external=true, state=hover"
  const [from] = name.split(" -> ");
  const { external } = Object.fromEntries(from!.split(", ").map((pair) => pair.split("=")));

  test(name, async ({ page }) => {
    // A hover, so a hover state is what the transition leads to; the end state itself is
    // measured in link.figma.spec.ts.
    expect(motion.trigger).toBe("ON_HOVER");
    expect(motion.transition).toBe("SMART_ANIMATE");
    expect(Array.isArray(motion.easing), "Figma's easing is a cubic-bezier curve").toBe(true);
    const curve = `cubic-bezier(${(motion.easing as number[]).join(", ")})`;

    await page.goto("/link/figma");
    const link = page.locator(`[data-figma-link="${external}-default"] > a`);
    const css = await link.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        property: style.transitionProperty,
        duration: style.transitionDuration,
        timing: style.transitionTimingFunction,
      };
    });
    const properties = css.property.split(", ");
    expect.soft(properties, "transitioned properties").toContain("background-color");
    expect.soft(properties, "transitioned properties").toContain("color");
    expect.soft(css.duration, "transition duration").toBe(`${motion.durationMs / 1000}s`);
    expect.soft(css.timing, "transition curve").toBe(curve);
  });
}

test("with prefers-reduced-motion: reduce, the link doesn't transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/link/figma");
  const link = page.locator(`[data-figma-link="false-default"] > a`);
  const css = await link.evaluate((el) => {
    const style = getComputedStyle(el);
    return { property: style.transitionProperty };
  });
  expect(css.property).toBe("none");
});

test("the fill really fades in over the transition, not at once", async ({ page }) => {
  await page.goto("/link/figma");
  const link = page.locator(`[data-figma-link="false-default"] > a`);
  const fill = () => link.evaluate((el) => getComputedStyle(el).backgroundColor);
  // Slow every animation to 1/20th, so that a moment in the fade can be read.
  const client = await page.context().newCDPSession(page);
  await client.send("Animation.enable");
  await client.send("Animation.setPlaybackRate", { playbackRate: 0.05 });
  await link.hover();
  await page.waitForTimeout(300);
  const midway = await fill();
  expect(midway, "the fill part-way through").not.toBe("rgba(0, 0, 0, 0)");
  // It ends opaque: the link colour, with no alpha left in its serialisation.
  await expect.poll(fill, { timeout: 10000 }).not.toContain("/");
});
