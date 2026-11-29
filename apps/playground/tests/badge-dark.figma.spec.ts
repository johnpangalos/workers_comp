import { test } from "@playwright/test";
import { expectPageToMatchFigma, loadFigmaPage, waitForInter } from "./figma";

// The Figma "Badge / dark" frame: the five statuses in dark mode, as a page. The page is rendered
// with the system in dark mode, so the theme's dark tokens apply, as they do in Figma's dark mode.
const nodes = loadFigmaPage(new URL("../figma/badge-dark.json", import.meta.url));

test("Badge / dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/badge/figma-dark");
  await waitForInter(page);
  await page.evaluate(() => document.fonts.load("500 12px 'Fira Code'"));

  const frame = page.locator('[data-figma-frame="badge-dark"]');
  const badge = (status: string) => frame.locator(`[data-status="${status}"]`);
  // A badge's label: its span that isn't the swatch.
  const label = (status: string) => badge(status).locator("span:not([data-slot])");

  await expectPageToMatchFigma(nodes, {
    "Badge / dark": frame,
    "Badge / dark > status": badge("open"),
    "Badge / dark > status > status": label("open"),
    "Badge / dark > status (2)": badge("pending"),
    "Badge / dark > status (2) > status": label("pending"),
    "Badge / dark > status (3)": badge("on-hold"),
    "Badge / dark > status (3) > swatch": badge("on-hold").locator('[data-slot="swatch"]'),
    "Badge / dark > status (3) > status": label("on-hold"),
    "Badge / dark > status (4)": badge("denied"),
    "Badge / dark > status (4) > status": label("denied"),
    "Badge / dark > status (5)": badge("closed"),
    "Badge / dark > status (5) > status": label("closed"),
  });
});
