import type { Locator, Page } from "@playwright/test";

/** Presses Tab until the chip has keyboard focus, as a person would. */
export async function tabTo(page: Page, chip: Locator) {
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    if (await chip.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the chip");
}
