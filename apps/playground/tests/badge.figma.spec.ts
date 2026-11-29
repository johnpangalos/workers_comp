import { test } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForFonts } from "./figma";

// Every entry of the Figma "Badge" component set against the rendered Badge: the values each is
// drawn with, exactly. A `> swatch` entry is measured on the swatch inside the matching badge.
const variants = loadFigmaNodes(new URL("../figma/badge.json", import.meta.url));

for (const [name, node] of Object.entries(variants)) {
  // "status=on-hold, state=focus > swatch" → status "on-hold", state "focus", part "swatch"
  const [variant, part] = name.split(" > ");
  const { status, state } = Object.fromEntries(variant!.split(", ").map((pair) => pair.split("=")));

  test(name, async ({ page }) => {
    await page.goto("/badge/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await waitForFonts(page);

    // The span badge for default; the link badge for focus, which takes keyboard focus the way a
    // person gives it.
    let badge = page.locator(`span[data-status="${status}"]`);
    if (state === "focus") {
      badge = page.locator(`a[data-status="${status}"]`);
      await page.keyboard.press("Tab"); // keyboard focus, so the focus ring shows
      await badge.focus();
    }

    let measured = badge;
    if (part === "swatch") measured = badge.locator('[data-slot="swatch"]');
    await expectToMatchFigma(measured, node);
  });
}
