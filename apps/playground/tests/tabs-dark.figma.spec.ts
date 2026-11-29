import { expect, test, type Page } from "@playwright/test";
import { expectPageToMatchFigma, loadFigmaPage, skip, waitForInter, type FigmaPageBox } from "./figma";

// Figma's "Tabs (dark)" frame: the Tabs and a row of three single tabs, under data-theme="dark" on
// the figma page. Every key of the export is located and measured; the focus ring is the focused
// tab's CSS outline, so it is asserted on that tab below instead.
const nodes = loadFigmaPage(new URL("../figma/tabs-dark.json", import.meta.url));

// The labels are Crimson Pro (the Footnote serif): wait until its weights are loaded too.
async function waitForSerif(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.load("700 16px 'Crimson Pro'");
    await document.fonts.load("400 18px 'Crimson Pro'");
    await document.fonts.ready;
  });
}

test("Tabs (dark): every node of the frame matches Figma, and the focus ring is the focused tab's outline", async ({
  page,
}) => {
  await page.goto("/tabs/figma");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForInter(page);
  await waitForSerif(page);

  // The states, put the way a person reaches them: the focus tab by keyboard, the hover tab by mouse.
  const frame = page.locator('[data-figma="tabs-dark"]');
  const tabs = page.locator('[data-figma="tabs-dark"] > [data-slot="tabs"]');
  const list = tabs.locator('[role="tablist"]');
  const row = page.locator('[data-figma="tabs-dark-states"]');
  const hoverTab = row.getByRole("tab").nth(0);
  const focusTab = row.getByRole("tab").nth(1);
  const disabledTab = row.getByRole("tab").nth(2);

  await page.keyboard.press("Tab"); // keyboard focus, so the focus ring shows
  await focusTab.focus();
  await expect(focusTab).toHaveAttribute("data-focus-visible", "");
  await hoverTab.hover();
  await expect(hoverTab).toHaveAttribute("data-hovered", "");
  await expect(disabledTab).toBeDisabled();

  const overview = list.getByRole("tab", { name: "overview", exact: true });
  const activity = list.getByRole("tab", { name: "activity", exact: true });
  const settings = list.getByRole("tab", { name: "settings", exact: true });
  const panel = tabs.locator('[role="tabpanel"]').filter({ hasText: "Overview panel" });

  // A container of text-hugging children isn't compared for width: its width is the sum of text
  // widths, which add up past a pixel (as the light spec's TabList and Tabs). A child placed after
  // other text-hugging children is placed by those widths, so its position isn't compared (expectPageToMatchFigma can't take y alone); its size and values are.
  const hugsText = { width: false } as const;
  await expectPageToMatchFigma(nodes, {
    "Tabs (dark)": { element: frame, ...hugsText },
    "Tabs (dark) > Tabs": { element: tabs, ...hugsText },
    "Tabs (dark) > Tabs > TabList": { element: list, ...hugsText },
    "Tabs (dark) > Tabs > TabList > overview": overview,
    "Tabs (dark) > Tabs > TabList > overview > overview": overview.locator("span"),
    "Tabs (dark) > Tabs > TabList > activity": activity,
    "Tabs (dark) > Tabs > TabList > activity > activity": activity.locator("span"),
    "Tabs (dark) > Tabs > TabList > tab": { element: settings, position: false },
    "Tabs (dark) > Tabs > TabList > tab > settings": settings.locator("span"),
    "Tabs (dark) > Tabs > Overview panel": panel,
    "Tabs (dark) > Tabs > Overview panel > Overview panel": panel.locator("span"),
    "Tabs (dark) > States": { element: row, ...hugsText },
    "Tabs (dark) > States > tab": hoverTab,
    "Tabs (dark) > States > tab > tab": hoverTab.locator("span"),
    "Tabs (dark) > States > tab (2)": focusTab,
    "Tabs (dark) > States > tab (2) > tab": focusTab.locator("span"),
    "Tabs (dark) > States > tab (2) > focus ring": skip(
      "the ring is the Tab's CSS outline, not a frame; its width, offset and colour are asserted on the focused tab below",
    ),
    "Tabs (dark) > States > tab (3)": { element: disabledTab, position: false },
    "Tabs (dark) > States > tab (3) > tab": disabledTab.locator("span"),
  });

  // The focus ring: dotted, at the ring's width, offset inside the box by the ring's own inset (its
  // x and its width), in the ring's colour. Chromium reports an oklch colour as written, so the
  // colour is read back through a canvas, as the helper reads its colours, as sRGB bytes.
  const ring = nodes["Tabs (dark) > States > tab (2) > focus ring"] as FigmaPageBox;
  expect(ring.dotted).toBe(true);
  const outline = await focusTab.evaluate((el) => {
    const style = getComputedStyle(el);
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    context.fillStyle = style.outlineColor;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return {
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      offset: parseFloat(style.outlineOffset),
      color: [r!, g!, b!].map((c) => c.toString(16).padStart(2, "0")).join(""),
    };
  });
  expect(outline.style, "outline style").toBe("dotted");
  expect(outline.width, "outline width").toBe(ring.strokeWeight);
  expect(outline.offset, "outline offset").toBe(-(ring.x + (ring.strokeWeight as number)));
  expect(`#${outline.color}`, "outline colour").toBe(ring.stroke);

  // Only the focused tab has an outline: the hover and disabled tabs draw none.
  for (const other of [hoverTab, disabledTab, overview]) {
    expect(await other.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
  }
});
