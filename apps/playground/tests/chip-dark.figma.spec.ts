import { expect, test, type Locator } from "@playwright/test";
import { tabTo } from "./chip-helpers";
import { expectPageToMatchFigma, loadFigmaPage, skip, waitForFonts, type FigmaPageNode } from "./figma";

// The dark page of the Figma Chip ("Chip / dark", Theme mode Dark) against the same chips in a
// wrapper with data-theme="dark". Hover and focus can't be on every chip at once, so each
// instance gets a test: its state is reached the way a person reaches it, and it, its parts and
// the root frame are compared while it is the one in that state; the other instances are skipped.
// The ring frame is drawn as the chip's outline, which a second test measures.
const page_ = loadFigmaPage(new URL("../figma/chip-dark.json", import.meta.url));
const keys = Object.keys(page_);
const instances = keys.filter((key) => (page_[key] as FigmaPageNode).type === "INSTANCE");

function locatorsFor(page: import("@playwright/test").Page, instanceKey: string) {
  const root = page.locator("[data-figma-dark]");
  const locate: Record<string, Parameters<typeof expectPageToMatchFigma>[1][string]> = {};
  for (const key of keys) {
    const node = page_[key]!;
    const index = instances.findIndex((instance) => key === instance || key.startsWith(`${instance} > `));
    if (node.parent === null) {
      locate[key] = { element: root, width: false };
    } else if (index < 0 || instances[index] !== instanceKey) {
      locate[key] = skip(`measured with its own state, in the test for ${instances[index]}`);
    } else {
      const chip = root.locator("> a").nth(index);
      // Each chip follows text-hugging siblings, whose fractions of a pixel add up along the row,
      // so only the first one's offset in the row can be compared.
      if (key === instanceKey && index === 0) locate[key] = chip;
      else if (key === instanceKey) locate[key] = { element: chip, position: false };
      else if (key.endsWith(" > focus ring"))
        locate[key] = skip("the ring is the chip's outline, measured in the focus ring test");
      else if (key.endsWith(" > check")) locate[key] = chip.locator("svg");
      else locate[key] = chip.locator("span");
    }
  }
  return { root, locate };
}

async function reachState(page: import("@playwright/test").Page, chip: Locator, state: string) {
  if (state === "hover") await chip.hover();
  if (state === "focus") await tabTo(page, chip);
}

for (const [index, instanceKey] of instances.entries()) {
  const node = page_[instanceKey]! as Extract<FigmaPageNode, { variant?: string | null }>;
  const variant = node.variant!;
  const state = /state=(\w+)/.exec(variant)![1]!;

  test(`${instanceKey}: ${variant}`, async ({ page }) => {
    await page.goto("/chip/figma-dark");
    await waitForFonts(page);
    const { root, locate } = locatorsFor(page, instanceKey);
    const chip = root.locator("> a").nth(index);
    await reachState(page, chip, state);
    await expectPageToMatchFigma(page_, locate);

    if (variant.includes("current=true")) {
      const drawn = await chip.locator("svg").evaluate((el) => ({
        stroke: getComputedStyle(el).stroke,
        color: getComputedStyle(el.parentElement!).color,
      }));
      expect(drawn.stroke).toBe(drawn.color);
    } else {
      await expect(chip.locator("svg")).toHaveCount(0);
    }
  });

  const ringKey = `${instanceKey} > focus ring`;
  if (ringKey in page_) {
    test(`${ringKey} is the chip's dotted outline`, async ({ page }) => {
      const ring = page_[ringKey]! as Extract<FigmaPageNode, { strokeWeight: unknown }>;
      await page.goto("/chip/figma-dark");
      await waitForFonts(page);
      const chip = page.locator("[data-figma-dark] > a").nth(index);
      await tabTo(page, chip);
      const outline = await chip.evaluate((el) => {
        const style = getComputedStyle(el);
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        context.fillStyle = style.outlineColor;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        return {
          style: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          offset: parseFloat(style.outlineOffset),
          color: "#" + [r!, g!, b!].map((c) => c.toString(16).padStart(2, "0")).join(""),
        };
      });
      expect(outline.style).toBe("dotted");
      expect(outline.width).toBe(ring.strokeWeight);
      expect(outline.offset).toBe(-ring.x);
      expect(outline.color).toBe(ring.stroke);
    });
  }
}
