import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectTextToMatchFigma,
  expectToMatchFigma,
  loadFigmaNodes,
  waitForInter,
  type FigmaText,
} from "./figma";

// Every entry of the Figma "Select" export (the SelectTrigger and SelectOption variants, the Listbox
// and its Options, and the field's two variants) against the rendered Selects on the figma page: the
// values each is drawn with, exactly. A `> child` entry is the child inside its parent, and its place
// in the parent is compared too: a trigger's chevron, an option in the Options column, an option's
// text in the option, the field's trigger in its column.
const nodes = loadFigmaNodes(new URL("../figma/select.json", import.meta.url));

// Opens a Select the way a person does, with a click on its trigger, and returns its listbox.
async function open(page: Page, wrapper: string) {
  await page.locator(`[data-figma="${wrapper}"]`).getByRole("button").click();
  const listbox = page.getByRole("listbox");
  await expect(listbox).toBeVisible();
  return listbox;
}

for (const [name, node] of Object.entries(nodes)) {
  const [key, child, grandchild] = name.split(" > ");

  test(name, async ({ page }) => {
    await page.goto("/select/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await waitForInter(page);

    let element: Locator;
    let parent: Locator | null = null;

    if (key!.startsWith("SelectTrigger/")) {
      // "SelectTrigger/state=hover, invalid=true" → the trigger in the wrapper "hover-true".
      const { state, invalid } = Object.fromEntries(
        key!
          .slice("SelectTrigger/".length)
          .split(", ")
          .map((pair) => pair.split("=")),
      );
      const trigger = page.locator(`[data-figma-trigger="${state}-${invalid}"]`).getByRole("button");
      element = trigger;
      // Put the trigger in the Figma state the way a person would.
      if (state === "hover") await element.hover();
      if (state === "focus") {
        await page.keyboard.press("Tab"); // keyboard focus, so the focus-visible border shows
        await element.focus();
      }
      if (state === "disabled") await expect(element).toBeDisabled();
      if (state === "open") {
        await element.click();
        await expect(element).toHaveAttribute("aria-expanded", "true");
      }
      // "… > Chevron": the chevron inside the trigger.
      if (child !== undefined) {
        parent = trigger;
        element = trigger.locator("svg");
      }
    } else if (key!.startsWith("SelectOption/")) {
      // The four options of the "options" Select are four states: open it and point at the
      // highlighted one, which moves focus (and the highlight) off the selected one. The selected
      // option with the pointer on it is in the "options-selected" Select.
      const state = key!.slice("SelectOption/state=".length);
      let [wrapper, pointedAt] = ["options", "highlighted"];
      if (state === "selected-highlighted") [wrapper, pointedAt] = ["options-selected", state];
      const listbox = await open(page, wrapper);
      await listbox.locator(`[data-value="${pointedAt}"]`).hover();
      await expect(listbox.locator(`[data-value="${pointedAt}"]`)).toBeFocused();
      element = listbox.locator(`[data-value="${state}"]`);
      if (state.startsWith("selected")) await expect(element).toHaveAttribute("aria-selected", "true");
      if (state === "disabled") await expect(element).toHaveAttribute("aria-disabled", "true");
    } else if (key === "Listbox" || key === "Options") {
      // Back is selected and the pointer is on Shoulder, as in Figma.
      const listbox = await open(page, "listbox");
      const shoulder = listbox.getByRole("option", { name: "Shoulder" });
      await shoulder.hover();
      await expect(shoulder).toBeFocused();
      const options = listbox.locator(":scope > div");
      element = listbox;
      if (key === "Options") element = options;
      if (child !== undefined) {
        parent = options;
        element = listbox.getByRole("option", { name: child, exact: true });
      }
      // "Options > Head > Head": the option's text, in the option.
      if (grandchild !== undefined) {
        parent = element;
        element = element.getByText(grandchild, { exact: true });
      }
    } else {
      // "Select/invalid=true" → the field in the wrapper "field-true"; its child is the trigger.
      const invalid = key!.slice("Select/invalid=".length);
      const field = page.locator(`[data-figma="field-${invalid}"] > [data-slot="select"]`);
      element = field;
      if (child !== undefined) {
        parent = field;
        element = field.getByRole("button");
      }
    }

    if ((node as unknown as FigmaText).type === "TEXT") {
      await expectTextToMatchFigma(element, node as unknown as FigmaText);
    } else {
      await expectToMatchFigma(element, node);
    }
    if (parent) {
      // A child's place in its parent, from the parent's edge (the parent's padding counts).
      const [box, parentBox] = [await element.boundingBox(), await parent.boundingBox()];
      expect(box!.x - parentBox!.x, "x in the parent").toBeCloseTo(node.x, 0);
      expect(box!.y - parentBox!.y, "y in the parent").toBeCloseTo(node.y, 0);
    }
  });
}

test("Listbox: it opens below the trigger, spacing/1 (4px) away, and as wide as it", async ({ page }) => {
  await page.goto("/select/figma");
  await waitForInter(page);
  const trigger = page.locator('[data-figma="listbox"]').getByRole("button");
  const listbox = await open(page, "listbox");
  const [triggerBox, listboxBox] = [await trigger.boundingBox(), await listbox.boundingBox()];
  expect(listboxBox!.x).toBeCloseTo(triggerBox!.x, 0);
  expect(listboxBox!.y - (triggerBox!.y + triggerBox!.height)).toBeCloseTo(4, 0);
  expect(listboxBox!.width).toBeCloseTo(triggerBox!.width, 0);
});

// States beyond the export, each reached the way a person reaches it, against the export's values.
test.describe("states beyond the export", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/select/figma");
    await page.addStyleTag({ content: "* { transition: none !important; }" });
    await waitForInter(page);
  });

  test("an invalid, disabled Select shows the disabled look, also when pointed at", async ({ page }) => {
    const trigger = page.locator('[data-figma-trigger="disabled-true"]').getByRole("button");
    await trigger.hover({ force: true });
    await expect(trigger).not.toHaveAttribute("data-hovered");
    await expectToMatchFigma(trigger, nodes["SelectTrigger/state=disabled, invalid=true"]!);
    await expectToMatchFigma(trigger, nodes["SelectTrigger/state=disabled, invalid=false"]!);
  });

  test("an open invalid Select, still hovered, keeps the red 2px squarer border", async ({ page }) => {
    const trigger = page.locator('[data-figma-trigger="hover-true"]').getByRole("button");
    await trigger.hover();
    await trigger.click();
    await expect(trigger).toHaveAttribute("data-open");
    await trigger.hover();
    await expect(trigger).toHaveAttribute("data-hovered");
    await expectToMatchFigma(trigger, nodes["SelectTrigger/state=open, invalid=true"]!);
  });

  test("hovering an open trigger keeps the open look", async ({ page }) => {
    const trigger = page.locator('[data-figma-trigger="hover-false"]').getByRole("button");
    await trigger.click();
    await expect(trigger).toHaveAttribute("data-open");
    await trigger.hover();
    await expect(trigger).toHaveAttribute("data-hovered");
    await expectToMatchFigma(trigger, nodes["SelectTrigger/state=open, invalid=false"]!);
  });

  test("a very long selected label truncates, and the chevron stays 16px and in place", async ({ page }) => {
    const trigger = page.locator('[data-figma="long"]').getByRole("button");
    const chevron = trigger.locator("svg");
    const value = chevron.locator("xpath=preceding-sibling::*[1]");
    const [box, triggerBox] = [await chevron.boundingBox(), await trigger.boundingBox()];
    const figma = nodes["SelectTrigger/state=default, invalid=false > Chevron"]!;
    expect(box!.width).toBe(figma.width);
    expect(box!.height).toBe(figma.height);
    expect(box!.x - triggerBox!.x).toBeCloseTo(figma.x, 0);
    expect(box!.y - triggerBox!.y).toBeCloseTo(figma.y, 0);
    expect(triggerBox!.height).toBe(56);
    expect(await value.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await expect(value).toHaveCSS("text-overflow", "ellipsis");
  });

  test("a disabled option that is pointed at is never highlighted", async ({ page }) => {
    const listbox = await open(page, "listbox");
    const knee = listbox.getByRole("option", { name: "Knee" });
    await knee.hover();
    await expect(knee).not.toBeFocused();
    await expect(knee).not.toHaveAttribute("data-highlighted");
    await expect(knee).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test("a consumer's className overrides the Select's width and an option's corners", async ({ page }) => {
    const field = page.locator('[data-figma="overrides"] > [data-slot="select"]');
    expect((await field.boundingBox())!.width).toBe(384);
    const listbox = await open(page, "overrides");
    const square = listbox.getByRole("option", { name: "Square" });
    await expect(square).toHaveCSS("border-top-left-radius", "0px");
    await square.hover();
    await expect(square).toHaveAttribute("data-highlighted");
    await expect(square).toHaveCSS("border-top-left-radius", "0px");
  });
});
