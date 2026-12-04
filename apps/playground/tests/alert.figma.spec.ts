import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectPageToMatchFigma,
  expectToMatchFigma,
  type FigmaPageNode,
  loadFigmaExport,
  loadFigmaNodes,
  nodesOf,
  waitForFonts,
} from "./figma";

// The Alert's Figma export (node 98:250, "Footnote"), measured on /alert/figma: the component
// entries (both variants, every tone) with expectToMatchFigma, and the Body and Box entries as
// pages, with expectPageToMatchFigma, so each child is measured at its place in its parent.
// The stripes are not in the export, so a test of their own checks them against the theme.

const file = new URL("../figma/alert.json", import.meta.url);
const tones = ["info", "success", "warning", "error"] as const;

// The page's alerts: the root of the variant and tone, which is unique on the page.
const alertRoot = (page: Page, variant: string, tone: string) =>
  page.locator(`div[data-variant="${variant}"][data-tone="${tone}"]`);

// Crimson Pro's faces the page's type uses: the title (700), the banner's title (500) and the
// description (400). Figma's text is measured in them.
async function loadFonts(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.load("700 18px 'Crimson Pro'");
    await document.fonts.load("500 30px 'Crimson Pro'");
    await document.fonts.load("16px 'Crimson Pro'");
    await document.fonts.ready;
  });
}

async function open(page: Page) {
  await page.goto("/alert/figma");
  await waitForFonts(page);
  await loadFonts(page);
}

// The element a page entry is, from the alert's root: each segment of its key steps into the body
// or box, or the title or description inside it. A text is the description it sits in.
function within(root: Locator, segments: string[]): Locator {
  let at = root;
  for (const segment of segments) {
    if (segment === "Band") at = root.locator('[data-slot="band"]');
    else if (segment.startsWith("Body ")) at = root.locator('[data-slot="body"]');
    else if (segment.startsWith("Box ")) at = root.locator('[data-slot="box"]');
    else if (segment === "Alert title") at = at.locator('[data-slot="title"]');
    else if (segment === "Description") at = at.locator('[data-slot="description"]');
  }
  return at;
}

const inTree = (key: string, head: string) => key === head || key.startsWith(`${head} > `);

// The component entries: "Alert/variant=inline, tone=info" is the root, "… > Band" its band and
// "… > Alert title" its body (the frame whose label is the title).
const components = Object.entries(loadFigmaNodes(file)).filter(([key]) => key.startsWith("Alert/variant="));

for (const [name, node] of components) {
  test(name, async ({ page }) => {
    await open(page);
    const [head, part] = name.split(" > ");
    const [, variant, tone] = /^Alert\/variant=(\w+), tone=(\w+)$/.exec(head!)!;
    const root = alertRoot(page, variant!, tone!);
    let element = root;
    if (part === "Band") element = root.locator('[data-slot="band"]');
    if (part === "Alert title") element = root.locator('[data-slot="body"]');
    await expectToMatchFigma(element, node);
  });
}

// The Body and Box entries, for each tone, as pages: the export's own parents place each child.
const pageNodes = nodesOf<FigmaPageNode>(loadFigmaExport(file));

for (const tone of tones) {
  for (const [head, variant] of [
    [`Body ${tone}`, "inline"],
    [`Box ${tone}`, "banner"],
  ] as const) {
    test(head, async ({ page }) => {
      await open(page);
      const root = alertRoot(page, variant, tone);
      const subset = Object.fromEntries(Object.entries(pageNodes).filter(([key]) => inTree(key, head)));
      const locate = Object.fromEntries(
        Object.keys(subset).map((key) => [key, within(root, key.split(" > "))]),
      );
      await expectPageToMatchFigma(subset, locate);
    });
  }
}

test("the stripes are the theme's stripes-* and stripe-* utilities", async ({ page }) => {
  test.info().annotations.push({
    type: "figma: not measured",
    description:
      "stripes: drawn in Figma as a tiled image fill, checked here against the theme utility instead",
  });
  await open(page);

  // Each striped element, its stripe colour's theme variable, and its band width in px: the
  // inline band is 14px wide with 6px stripes, the banner 30px.
  const striped = [
    {
      label: "inline info band",
      at: alertRoot(page, "inline", "info").locator('[data-slot="band"]'),
      colour: "--color-hazard-ink",
      band: 6,
    },
    {
      label: "inline warning band",
      at: alertRoot(page, "inline", "warning").locator('[data-slot="band"]'),
      colour: "--color-hazard-ink",
      band: 6,
    },
    {
      label: "inline error band",
      at: alertRoot(page, "inline", "error").locator('[data-slot="band"]'),
      colour: "--color-hazard-ink",
      band: 6,
    },
    { label: "banner info", at: alertRoot(page, "banner", "info"), colour: "--color-gray-700", band: 30 },
    {
      label: "banner warning",
      at: alertRoot(page, "banner", "warning"),
      colour: "--color-gray-700",
      band: 30,
    },
    { label: "banner error", at: alertRoot(page, "banner", "error"), colour: "--color-gray-700", band: 30 },
  ];
  for (const { label, at, colour, band } of striped) {
    const { image, expected } = await at.evaluate((element, variable) => {
      // The colour as the browser computes it, from a probe that takes the theme variable.
      const probe = document.createElement("div");
      probe.style.backgroundColor = `var(${variable})`;
      document.body.append(probe);
      const expected = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { image: getComputedStyle(element).backgroundImage, expected };
    }, colour);
    expect(image, label).toMatch(/^repeating-linear-gradient\(120deg, /);
    expect(image, label).toContain(expected);
    expect(image, label).toMatch(new RegExp(`(^|[ ,(])${band}px[ ,)]`));
  }

  for (const at of [
    alertRoot(page, "inline", "success").locator('[data-slot="band"]'),
    alertRoot(page, "banner", "success"),
  ]) {
    expect(await at.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe("none");
  }
});
