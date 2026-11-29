import { expect, test } from "@playwright/test";
import { tabTo } from "./chip-helpers";
import { expectToMatchFigma, loadFigmaNodes, waitForFonts } from "./figma";

// Every variant of the Figma "Chip" component set against the rendered Chip: the values each is
// drawn with, exactly. A `> check` entry is the check before a current chip's label. Each state
// is reached the way a person reaches it: hover by hovering, focus by pressing Tab until the
// chip has it, disabled by rendering `disabled`.
const variants = loadFigmaNodes(new URL("../figma/chip.json", import.meta.url));

for (const [name, node] of Object.entries(variants)) {
  // "muted=false, current=true, state=hover > check" → muted "false", current "true", state
  // "hover", and the part "check".
  const [variant, part] = name.split(" > ");
  const { muted, current, state } = Object.fromEntries(variant!.split(", ").map((pair) => pair.split("=")));
  // The wrapper on the figma page that holds this variant: "plain-default", "muted-current-focus".
  const tone =
    [muted === "true" && "muted", current === "true" && "current"].filter(Boolean).join("-") || "plain";

  test(name, async ({ page }) => {
    await page.goto("/chip/figma");
    await waitForFonts(page);

    const chip = page.locator(`[data-figma-chip="${tone}-${state}"] > a`);
    if (state === "hover") await chip.hover();
    if (state === "focus") await tabTo(page, chip);
    if (part === undefined) {
      await expectToMatchFigma(chip, node);
      return;
    }
    const check = chip.locator("svg");
    await expectToMatchFigma(check, node);
    const [box, chipBox] = await Promise.all([check.boundingBox(), chip.boundingBox()]);
    expect.soft(Math.abs(box!.x - chipBox!.x - node.x), "check's x in the chip").toBeLessThan(1);
    expect.soft(Math.abs(box!.y - chipBox!.y - node.y), "check's y in the chip").toBeLessThan(1);
    // The check is drawn in the label's colour, 2px, with square ends.
    const drawn = await check.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        stroke: style.stroke,
        color: getComputedStyle(el.parentElement!).color,
        width: style.strokeWidth,
        fill: style.fill,
      };
    });
    expect(drawn.stroke).toBe(drawn.color);
    expect(drawn.width).toBe("2px");
    expect(drawn.fill).toBe("none");
  });
}

test("no variant that isn't current renders a check", async ({ page }) => {
  await page.goto("/chip/figma");
  await waitForFonts(page);
  // "muted-" also starts "muted-current-", so that prefix is left out.
  await expect(page.locator('[data-figma-chip^="plain-"] svg')).toHaveCount(0);
  await expect(
    page.locator('[data-figma-chip^="muted-"]:not([data-figma-chip^="muted-current-"]) svg'),
  ).toHaveCount(0);
  await expect(page.locator('[data-figma-chip^="current-"] svg')).toHaveCount(4);
  await expect(page.locator('[data-figma-chip^="muted-current-"] svg')).toHaveCount(4);
});

test("a mouse click leaves no outline, and only keyboard focus draws it", async ({ page }) => {
  await page.goto("/chip/figma");
  await waitForFonts(page);
  const chip = page.locator('[data-figma-chip="plain-default"] > a');
  await chip.click();
  await expect(chip).toBeFocused();
  expect(await chip.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
});

test("a chip has no transition", async ({ page }) => {
  await page.goto("/chip/figma");
  await waitForFonts(page);
  const chip = page.locator('[data-figma-chip="plain-default"] > a');
  expect(await chip.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
});
