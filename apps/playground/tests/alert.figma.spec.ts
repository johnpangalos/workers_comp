import { test } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForFonts } from "./figma";

// Every entry of the Figma "Alert" component set against the rendered Alert: the values each is
// drawn with, exactly. A `> …` entry is the description, measured on the description inside the
// alert of the same tone.
const variants = loadFigmaNodes(new URL("../figma/alert.json", import.meta.url));

for (const [name, node] of Object.entries(variants)) {
  // "tone=info > A short message…" → tone "info", and a part
  const [variant, part] = name.split(" > ");
  const { tone } = Object.fromEntries(variant!.split(", ").map((pair) => pair.split("=")));

  test(name, async ({ page }) => {
    await page.goto("/alert/figma");
    await waitForFonts(page);

    const alert = page.locator(`div[data-tone="${tone}"]:not([data-slot])`);
    let measured = alert;
    if (part !== undefined) measured = alert.locator('[data-slot="description"]');
    await expectToMatchFigma(measured, node);
  });
}
