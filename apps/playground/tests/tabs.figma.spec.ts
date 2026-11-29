import { expect, test, type Locator } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForInter } from "./figma";

// Every entry of the Figma "Tabs" node set (Tab, TabList, TabPanel and Tabs) against the rendered
// tabs on the figma page: the values each is drawn with, exactly. A `> child` entry is the child
// inside its parent: its y is its place in the parent, and its x too for the first child.
const variants = loadFigmaNodes(new URL("../figma/tabs.json", import.meta.url));

// The entries whose x is their place in the parent. The other children's x comes from the widths
// of the text before them, which add up past a pixel, so only their y is compared.
const firstChildren = ["TabList > Overview", "Tabs > TabList", "Tabs > Overview panel"];

// The entries that hold several text-hugging children: their width can't be compared exactly.
const holdChildren = ["TabList", "Tabs", "Tabs > TabList"];

for (const [name, node] of Object.entries(variants)) {
  // "Tab/selected=false, state=hover, …" → the target Tab in the wrapper of that name. "TabList > Overview" →
  // the Overview tab inside the TabList. "Tabs > Overview panel" → the panel inside the Tabs.
  const [key, child] = name.split(" > ");

  test(name, async ({ page }) => {
    await page.goto("/tabs/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await waitForInter(page);

    const tablist = page.locator('[data-figma="tablist"] [role="tablist"]');
    const tabsRoot = page.locator('[data-figma="tabs"] > [data-slot="tabs"]');
    const tabsTablist = page.locator('[data-figma="tabs"] [role="tablist"]');
    const tabsPanels = page.locator('[data-figma="tabs"] [role="tabpanel"]');
    let element: Locator;
    let parent: Locator | null = null;

    if (key!.startsWith("Tab/")) {
      // The variant's tab, in a list where its position and neighbour are real (see the page).
      const { state } = Object.fromEntries(
        key!
          .slice("Tab/".length)
          .split(", ")
          .map((pair) => pair.split("=")),
      );
      element = page.locator(`[data-figma-tab="${key}"] [role="tab"][data-figma-target]`);
      // Put the tab in the Figma state the way a person would.
      if (state === "hover") await element.hover();
      if (state === "focus") {
        await page.keyboard.press("Tab"); // keyboard focus, so the focus ring shows
        await element.focus();
      }
      if (state === "disabled") await expect(element).toBeDisabled();
    } else if (child === undefined) {
      element = {
        TabList: tablist,
        TabPanel: page.locator('[data-figma="tabpanel"] [role="tabpanel"]'),
        Tabs: tabsRoot,
      }[key!]!;
    } else if (key === "TabList") {
      parent = tablist;
      element = tablist.getByRole("tab", { name: child, exact: true });
    } else {
      parent = tabsRoot;
      element = tabsPanels.filter({ hasText: child });
      if (child === "TabList") element = tabsTablist;
    }

    await expectToMatchFigma(element, node, { width: !holdChildren.includes(name) });
    if (parent) {
      // A child's place in its parent, from the parent's edge (the parent's padding counts).
      const [box, parentBox] = [await element.boundingBox(), await parent.boundingBox()];
      expect(box!.y - parentBox!.y, "y in the parent").toBeCloseTo(node.y, 0);
      if (firstChildren.includes(name)) {
        expect(box!.x - parentBox!.x, "x in the parent").toBeCloseTo(node.x, 0);
      }
    }
  });
}

test("Tabs: the panels that aren't selected are not displayed, though the panel class sets flex", async ({
  page,
}) => {
  await page.goto("/tabs/figma");
  const panels = page.locator('[data-figma="tabs"] [role="tabpanel"]');
  await expect(panels.filter({ hasText: "Overview panel" })).toHaveCSS("display", "flex");
  await expect(panels.filter({ hasText: "Activity panel" })).toHaveCSS("display", "none");
  await expect(panels.filter({ hasText: "Settings panel" })).toHaveCSS("display", "none");
});

// Corners Figma has no variant for, and the neighbour rule following the selection. Radii are
// [top-left, top-right, bottom-right, bottom-left], as drawn (clamped to half the box).
const SM = 4;
const LG = 8;
const PILL = 20;

async function cornersOf(tab: Locator) {
  return tab.evaluate((el) => {
    const style = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    return ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((corner) =>
      Math.min(parseFloat(style[`border${corner}Radius` as "borderTopLeftRadius"]), width / 2, height / 2),
    );
  });
}

/** The tab's fill and label colour as sRGB hex, as Figma's export writes them. */
async function coloursOf(tab: Locator) {
  return tab.evaluate((el) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const hex = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return "#" + [r!, g!, b!].map((c) => c.toString(16).padStart(2, "0")).join("");
    };
    const style = getComputedStyle(el);
    return { fill: hex(style.backgroundColor), color: hex(style.color) };
  });
}
const colours = (key: string) => ({ fill: variants[key]!.fill, color: variants[key]!.label!.color });

test.describe("Tab corners", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tabs/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
  });

  test("a single tab is both first and last: pill-shaped all round, selected or not", async ({ page }) => {
    for (const name of ["Single", "Single selected"]) {
      const tab = page.getByRole("tablist", { name, exact: true }).getByRole("tab");
      expect(await cornersOf(tab), name).toEqual([PILL, PILL, PILL, PILL]);
    }
  });

  test("with no tab selected, no corner tightens", async ({ page }) => {
    const tabs = page.locator(
      '[data-figma-tab="Tab/selected=false, state=default, position=middle, neighbor=none"] [role="tab"]',
    );
    expect(await cornersOf(tabs.nth(0))).toEqual([PILL, LG, LG, PILL]);
    expect(await cornersOf(tabs.nth(1))).toEqual([LG, LG, LG, LG]);
    expect(await cornersOf(tabs.nth(2))).toEqual([LG, PILL, PILL, LG]);
  });

  test("selected first or last: only the one neighbour it has tightens", async ({ page }) => {
    const first = page.locator(
      '[data-figma-tab="Tab/selected=true, state=default, position=first, neighbor=none"] [role="tab"]',
    );
    expect(await cornersOf(first.nth(0))).toEqual([PILL, PILL, PILL, PILL]);
    expect(await cornersOf(first.nth(1))).toEqual([SM, LG, LG, SM]);
    expect(await cornersOf(first.nth(2))).toEqual([LG, PILL, PILL, LG]);
    const last = page.locator(
      '[data-figma-tab="Tab/selected=true, state=default, position=last, neighbor=none"] [role="tab"]',
    );
    expect(await cornersOf(last.nth(0))).toEqual([PILL, LG, LG, PILL]);
    expect(await cornersOf(last.nth(1))).toEqual([LG, SM, SM, LG]);
    expect(await cornersOf(last.nth(2))).toEqual([PILL, PILL, PILL, PILL]);
  });

  test("the neighbours follow the selection, by click and by arrow keys, and a disabled neighbour tightens", async ({
    page,
  }) => {
    const list = page.getByRole("tablist", { name: "Follow" });
    const [a, b, c, d] = ["A", "B", "C", "D"].map((name) => list.getByRole("tab", { name, exact: true }));
    expect(await cornersOf(a!)).toEqual([PILL, PILL, PILL, PILL]);
    expect(await cornersOf(b!)).toEqual([SM, LG, LG, SM]);
    expect(await cornersOf(c!)).toEqual([LG, LG, LG, LG]);
    expect(await cornersOf(d!)).toEqual([LG, PILL, PILL, LG]);

    await b!.click();
    await expect(b!).toHaveAttribute("aria-selected", "true");
    expect(await cornersOf(a!), "A is before the selected tab").toEqual([PILL, SM, SM, PILL]);
    expect(await cornersOf(b!)).toEqual([PILL, PILL, PILL, PILL]);
    expect(await cornersOf(c!), "the disabled C is after it, and tightens").toEqual([SM, LG, LG, SM]);
    expect(await cornersOf(d!)).toEqual([LG, PILL, PILL, LG]);

    // ArrowRight skips the disabled C and selects D.
    await page.keyboard.press("ArrowRight");
    await expect(d!).toHaveAttribute("aria-selected", "true");
    expect(await cornersOf(a!)).toEqual([PILL, LG, LG, PILL]);
    expect(await cornersOf(b!)).toEqual([LG, LG, LG, LG]);
    expect(await cornersOf(c!), "the disabled C is before it, and tightens").toEqual([LG, SM, SM, LG]);
    expect(await cornersOf(d!)).toEqual([PILL, PILL, PILL, PILL]);

    await page.keyboard.press("Home");
    await expect(a!).toHaveAttribute("aria-selected", "true");
    expect(await cornersOf(a!)).toEqual([PILL, PILL, PILL, PILL]);
    expect(await cornersOf(b!)).toEqual([SM, LG, LG, SM]);
    expect(await cornersOf(c!)).toEqual([LG, LG, LG, LG]);
    expect(await cornersOf(d!)).toEqual([LG, PILL, PILL, LG]);
  });

  test("a selected disabled tab is pill-shaped and grey, and its neighbours tighten", async ({ page }) => {
    const list = page.getByRole("tablist", { name: "Selected disabled" });
    const [a, b, c] = ["A", "B", "C"].map((name) => list.getByRole("tab", { name, exact: true }));
    expect(await cornersOf(a!)).toEqual([PILL, SM, SM, PILL]);
    expect(await cornersOf(b!)).toEqual([PILL, PILL, PILL, PILL]);
    expect(await cornersOf(c!)).toEqual([SM, PILL, PILL, SM]);
    // Disabled colours win over selected ones.
    expect(await coloursOf(b!)).toEqual(
      colours("Tab/selected=false, state=disabled, position=middle, neighbor=none"),
    );
  });

  test("a disabled tab never shows hover", async ({ page }) => {
    const tab = page.locator(
      '[data-figma-tab="Tab/selected=false, state=disabled, position=middle, neighbor=none"] [data-figma-target]',
    );
    await tab.hover({ force: true });
    await expect(tab).not.toHaveAttribute("data-hovered");
    expect(await coloursOf(tab)).toEqual(
      colours("Tab/selected=false, state=disabled, position=middle, neighbor=none"),
    );
  });

  test("hovering the selected tab keeps its fill", async ({ page }) => {
    const tab = page.locator(
      '[data-figma-tab="Tab/selected=true, state=default, position=middle, neighbor=none"] [data-figma-target]',
    );
    await tab.hover();
    await expect(tab).toHaveAttribute("data-hovered");
    expect(await coloursOf(tab)).toEqual(
      colours("Tab/selected=true, state=default, position=middle, neighbor=none"),
    );
  });

  test("a consumer's rounded-none squares every corner, on the selected tab and its neighbours too", async ({
    page,
  }) => {
    const tabs = page.getByRole("tablist", { name: "Rounded none" }).getByRole("tab");
    await expect(tabs).toHaveCount(3);
    for (let i = 0; i < 3; i++) expect(await cornersOf(tabs.nth(i)), `tab ${i}`).toEqual([0, 0, 0, 0]);
  });

  test("the corners mirror in a right-to-left list", async ({ page }) => {
    await page.locator('[data-case="follow"]').evaluate((el) => el.setAttribute("dir", "rtl"));
    const list = page.getByRole("tablist", { name: "Follow" });
    // A is selected and first (on the right); B, after it, tightens the corners facing A: its right ones.
    expect(await cornersOf(list.getByRole("tab", { name: "B", exact: true }))).toEqual([LG, SM, SM, LG]);
    expect(await cornersOf(list.getByRole("tab", { name: "D", exact: true }))).toEqual([PILL, LG, LG, PILL]);
  });
});
