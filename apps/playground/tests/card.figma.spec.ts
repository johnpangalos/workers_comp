import { test } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForInter } from "./figma";

// Every entry of the Figma Card export against the rendered parts: the values each is drawn with,
// exactly. The parts on their own (CardTitle, CardHeader, CardFooter, …) are measured on the page's
// standalone parts, and the `Card > …` entries on the parts inside the Card.
const nodes = loadFigmaNodes(new URL("../figma/card.json", import.meta.url));

// Where each part renders on the page, by its export key's first segment and its data-slot.
const roots: Record<string, string> = {
  CardTitle: "#title [data-slot=card-title]",
  CardDescription: "#description [data-slot=card-description]",
  CardContent: "#content [data-slot=card-content]",
  CardHeader: "#header [data-slot=card-header]",
  CardFooter: "#footer [data-slot=card-footer]",
  Card: "#card [data-slot=card]",
};

// A child entry: the part inside its parent, by what the export names it.
const children: Record<string, string> = {
  "Report an injury": "[data-slot=card-title]",
  "Tell us what happened and when it happened.": "[data-slot=card-description]",
  "We review new claims within two working days.": "[data-slot=card-content]",
  CardHeader: "[data-slot=card-header]",
  CardFooter: "[data-slot=card-footer]",
  Button: "button >> nth=0",
  "Button (2)": "button >> nth=1",
};

for (const [name, node] of Object.entries(nodes)) {
  const [parent, child] = name.split(" > ");

  test(name, async ({ page }) => {
    await page.goto("/card/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await waitForInter(page);

    let measured = page.locator(roots[parent!]!);
    if (child !== undefined) measured = measured.locator(children[child]!);
    await expectToMatchFigma(measured, node);
  });
}
