import type { Page } from "@playwright/test";

/**
 * Waits until the page's serif (Crimson Pro) and mono (Fira Code) text is drawn in those faces, the
 * Footnote style's. Call it after `waitForFonts(page)` and before measuring: in a fallback face,
 * anything that hugs text has the wrong width. `waitForFonts` loads them too, but in the "without
 * preflight" project it then deletes rules from the stylesheet that also holds the @font-face
 * rules, and the faces can be loading again when the test measures (`font-display: block` lays
 * text out in the fallback's metrics meanwhile): on CI the focused Links measured 4px wide.
 */
export async function waitForFootnoteFonts(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.load("18px 'Crimson Pro'");
    await document.fonts.load("14px 'Fira Code'");
    await document.fonts.ready;
  });
}
