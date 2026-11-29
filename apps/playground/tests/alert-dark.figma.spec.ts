import { test, type Locator, type Page } from "@playwright/test";
import { expectPageToMatchFigma, loadFigmaPage, waitForInter } from "./figma";

// The Alert's "Alert (dark)" frame (node 249:523): the eight alerts on the dark page, the four
// inline and the four banners, each measured with its parts. The page is in the dark colour
// scheme, so the paper and ink come from the dark theme.

const nodes = loadFigmaPage(new URL("../figma/alert-dark.json", import.meta.url));

async function loadFonts(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.load("700 18px 'Crimson Pro'");
    await document.fonts.load("500 30px 'Crimson Pro'");
    await document.fonts.load("16px 'Crimson Pro'");
    await document.fonts.ready;
  });
}

// Maps every key of the export to its element. The n-th alert in page order is "Alert title" (n=1)
// or "Alert title (n)": 1 to 4 inline (info, success, warning, error), 5 to 8 banners. The segments
// after it step into its band, body or box, then the title or description, and a description's text
// is the description it sits in.
function locateAll(page: Page): Record<string, Locator> {
  const frame = page.locator("div.w-fit:has(> div.w-md)");
  const alerts = frame.locator(":scope > .w-md > [data-variant]");
  const locate: Record<string, Locator> = {};
  for (const key of Object.keys(nodes)) {
    const segments = key.split(" > ");
    if (segments.length === 1) {
      locate[key] = frame;
      continue;
    }
    const number = /^Alert title(?: \((\d)\))?$/.exec(segments[1]!);
    if (!number) throw new Error(`${key} isn't an alert's entry`);
    const index = Number(number[1] ?? 1) - 1;
    let at = alerts.nth(index);
    for (const segment of segments.slice(2)) {
      if (segment === "Band") at = at.locator('[data-slot="band"]');
      else if (segment.startsWith("Body ")) at = at.locator('[data-slot="body"]');
      else if (segment.startsWith("Box ")) at = at.locator('[data-slot="box"]');
      else if (segment === "Alert title") at = at.locator('[data-slot="title"]');
      else if (segment === "Description") at = at.locator('[data-slot="description"]');
    }
    locate[key] = at;
  }
  return locate;
}

test("Alert (dark)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/alert/figma");
  await waitForInter(page);
  await loadFonts(page);
  await expectPageToMatchFigma(nodes, locateAll(page));
});
