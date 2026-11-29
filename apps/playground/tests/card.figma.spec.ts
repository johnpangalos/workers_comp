import { type Locator, type Page, test } from "@playwright/test";
import {
  expectPageToMatchFigma,
  expectToMatchFigma,
  loadFigmaNodes,
  loadFigmaPage,
  waitForFonts,
} from "./figma";

// The Figma Card against /card/figma, exactly. card.json is the Card set (both variants) and each
// part on its own; card-light.json and card-dark.json are the frames "Card light" and "Card dark",
// an unselected and a selected Card with the Theme mode set, measured all the way down (the body
// inside the Card, every part, Badge and Button, and every text). The page renders the same frames
// as #light and #dark.
const parts = loadFigmaNodes(new URL("../figma/card.json", import.meta.url));
const light = loadFigmaPage(new URL("../figma/card-light.json", import.meta.url));
const dark = loadFigmaPage(new URL("../figma/card-dark.json", import.meta.url));

// Where each export key's first segment renders.
const roots: Record<string, string> = {
  "Card/selected=false": "#light [data-slot=card] >> nth=0",
  "Card/selected=true": "#light [data-slot=card] >> nth=1",
  CardHeader: "#header [data-slot=card-header]",
  CardMeta: "#meta [data-slot=card-meta]",
  CardTitle: "#title [data-slot=card-title]",
  CardDate: "#date [data-slot=card-date]",
  CardDescription: "#description [data-slot=card-description]",
  CardContent: "#content [data-slot=card-content]",
  CardDetails: "#details [data-slot=card-details]",
  CardDetail: "#detail [data-slot=card-detail]",
  CardCode: "#code [data-slot=card-code]",
  CardFooter: "#footer [data-slot=card-footer]",
  "Card light": "#light",
  "Card dark": "#dark",
};

// A part inside its parent, by the name the export gives it (a layer name, or an instance's label).
const slots: Record<string, string> = {
  body: "[data-slot=card-body]",
  CardHeader: "[data-slot=card-header]",
  CardMeta: "[data-slot=card-meta]",
  "WC-2026-0412": "[data-slot=card-code]",
  "lower.back.strain": "[data-slot=card-title]",
  "October 14, 2026": "[data-slot=card-date]",
  "Lifting a box off the bottom shelf. Lig…": "[data-slot=card-description]",
  "Lifting a box off the bottom shelf. Light duty for two weeks.": "[data-slot=card-description]",
  CardDetails: "[data-slot=card-details]",
  CardFooter: "[data-slot=card-footer]",
  "Go to claim": "button",
};

// The CardDetail rows, by their label: the value in a page export, the term in a component's.
const rows = ["R. Okafor", "Northgate Print Supply", "adjuster", "employer"];

function locate(page: Page, key: string): Locator {
  const [root, ...path] = key.split(" > ");
  let element = page.locator(roots[root!]!);
  let previous = root!;
  for (const name of path) {
    const row = rows.indexOf(name) % 2;
    if (name === "Card") element = element.locator("[data-slot=card]").nth(0);
    else if (name === "Card (2)") element = element.locator("[data-slot=card]").nth(1);
    else if (rows.slice(0, 2).includes(previous)) {
      // A text inside a CardDetail: its term, or its value.
      if (name === previous) element = element.locator("[data-slot=card-detail-value]");
      else element = element.locator("[data-slot=card-detail-term]");
    } else if (name === previous && ["open", "Go to claim"].includes(name)) {
      // A Badge's or Button's label: the page wraps it in a span, as the Badge and Button pages do.
      element = element.locator(":scope > span:not([data-slot]):not([aria-hidden])");
    } else if (name === previous) {
      // An instance's own text: the element that holds it.
    } else if (row >= 0) element = element.locator("[data-slot=card-detail]").nth(row);
    else if (name === "open") element = element.locator(":scope > *").first();
    else element = element.locator(slots[name]!);
    previous = name;
  }
  return element;
}

async function open(page: Page) {
  await page.goto("/card/figma");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForFonts(page);
  // The Card's own faces, in every weight it draws, before anything is measured.
  await page.evaluate(() =>
    Promise.all(
      [
        "400 18px 'Crimson Pro'",
        "700 18px 'Crimson Pro'",
        "400 12px 'Fira Code'",
        "500 12px 'Fira Code'",
      ].map((font) => document.fonts.load(font)),
    ),
  );
}

// A CardDetail's label is its term, a child text in its own type, set on the baseline beside the
// value, so the row's box isn't where it is drawn. Its box, gap and alignment are measured here,
// and its term and value as texts, with their positions, in card-light.json and card-dark.json.
const detailRows = ["CardDetail", "CardDetails > adjuster", "CardDetails > employer"];

for (const [name, node] of Object.entries(parts)) {
  test(name, async ({ page }) => {
    await open(page);
    let measured = node;
    if (detailRows.includes(name)) measured = { ...node, label: null };
    await expectToMatchFigma(locate(page, name), measured);
  });
}

for (const [frame, nodes] of [
  ["Card light", light],
  ["Card dark", dark],
] as const) {
  test(frame, async ({ page }) => {
    await open(page);
    await expectPageToMatchFigma(
      nodes,
      Object.fromEntries(Object.keys(nodes).map((key) => [key, locate(page, key)])),
    );
  });
}
