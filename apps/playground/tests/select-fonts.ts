import type { Page } from "@playwright/test";
import { waitForFonts } from "./figma";

/**
 * Waits until the Select's text is drawn in the Footnote fonts: Crimson Pro (regular and bold) and
 * Fira Code, with the glyphs the Select draws (`✓`, `×`). The fonts load on first use
 * and a face with a `unicode-range` loads per glyph, so text that hugs would be measured in the
 * fallback before then. Call it after `page.goto`, in place of waitForFonts.
 */
export async function waitForSelectFonts(page: Page) {
  await waitForFonts(page);
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load("400 18px 'Crimson Pro'", "Option Head Back Shoulder Hand Knee Choose one"),
      document.fonts.load("400 16px 'Crimson Pro'", "Where the injury is. Choose the injured body part."),
      document.fonts.load("700 16px 'Crimson Pro'", "body.part"),
      document.fonts.load("500 12px 'Fira Code'", "✓"),
      document.fonts.load("400 14px 'Fira Code'", "×"),
    ]);
    await document.fonts.ready;
  });
}
