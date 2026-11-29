import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectPageToMatchFigma, expectToMatchFigma, loadFigmaNodes, type FigmaPageNode } from "./figma";
import { waitForSelectFonts } from "./select-fonts";
import { expectStripes, stripesChecked } from "./stripes";

// Every entry of the Figma "Select" export against the rendered Selects on the figma page: the
// values each is drawn with, exactly. The component entries are the SelectTrigger and SelectOption
// variants (a `> child` entry is the child inside its parent, and its place in the parent is
// compared too) and the field's two variants. The Listbox is a component entry, and "Options" with
// everything under it is a page entry, measured as a page (expectPageToMatchFigma).
const nodes = loadFigmaNodes(new URL("../figma/select.json", import.meta.url));

// Opens a Select the way a person does, with a click on its trigger, and returns its listbox.
async function open(page: Page, wrapper: string) {
  await page.locator(`[data-figma="${wrapper}"]`).getByRole("button").click();
  const listbox = page.getByRole("listbox");
  await expect(listbox).toBeVisible();
  return listbox;
}

async function start(page: Page) {
  await page.goto("/select/figma");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForSelectFonts(page);
}

/** Presses Tab, as a person would, until `element` has keyboard focus. */
async function tabTo(page: Page, element: Locator) {
  for (let presses = 0; presses < 40; presses++) {
    if (await element.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(element).toBeFocused();
}

/** The trigger is invalid and not disabled: it has stripes, which expectStripes checks. */
const stripes = { unmeasured: { Stripes: stripesChecked } };

for (const [name, node] of Object.entries(nodes)) {
  const [key, child] = name.split(" > ");
  // "Options" and everything under it is measured as a page, below.
  if (key === "Options") continue;

  test(name, async ({ page }) => {
    await start(page);

    let element: Locator;
    let parent: Locator | null = null;
    let options: Parameters<typeof expectToMatchFigma>[2];
    let striped: Locator | null = null;

    if (key!.startsWith("SelectTrigger/")) {
      // "SelectTrigger/state=hover, invalid=true" → the trigger in the wrapper "hover-true".
      const { state, invalid } = Object.fromEntries(
        key!
          .slice("SelectTrigger/".length)
          .split(", ")
          .map((pair) => pair.split("=")),
      );
      element = page.locator(`[data-figma-trigger="${state}-${invalid}"]`).getByRole("button");
      // Put the trigger in the Figma state the way a person would.
      if (state === "hover") await element.hover();
      if (state === "focus") await tabTo(page, element); // keyboard focus, so the ring shows
      if (state === "disabled") await expect(element).toBeDisabled();
      if (state === "open") {
        await element.click();
        await expect(element).toHaveAttribute("aria-expanded", "true");
        // Move the pointer off the trigger: open is not hover.
        await page.mouse.move(0, 0);
      }
      if (invalid === "true" && state !== "disabled" && child === undefined) {
        options = stripes;
        striped = element;
      }
      if (child === "Caret") {
        // Figma's "Caret": the 12px box after the value.
        parent = element;
        element = parent.locator(":scope > span").last();
        await expect(element).toHaveAttribute("aria-hidden", "true");
      }
    } else if (key!.startsWith("SelectOption/")) {
      // The options Select has the states default, highlighted, selected and disabled: open it and
      // point at the highlighted one, which moves focus (and the highlight) off the selected one.
      // The other Select has the one option that is selected and pointed at.
      const state = key!.slice("SelectOption/state=".length);
      let listbox: Locator;
      if (state === "selected-highlighted") {
        listbox = await open(page, "options-selected");
        await listbox.locator('[data-value="selected-highlighted"]').hover();
        await expect(listbox.locator('[data-value="selected-highlighted"]')).toBeFocused();
      } else {
        listbox = await open(page, "options");
        await listbox.locator('[data-value="highlighted"]').hover();
        await expect(listbox.locator('[data-value="highlighted"]')).toBeFocused();
      }
      const option = listbox.locator(`[data-value="${state}"]`);
      element = option;
      if (state.startsWith("selected")) await expect(option).toHaveAttribute("aria-selected", "true");
      if (state === "disabled") await expect(option).toHaveAttribute("aria-disabled", "true");
      if (child !== undefined) {
        // The "✓" is the span after the label, in the selected option only.
        parent = option;
        element = option.locator(":scope > span").nth(1);
        await expect(element).toHaveAttribute("aria-hidden", "true");
        await expect(element).toHaveText("✓");
      }
    } else if (key === "Listbox") {
      // Back is selected and the pointer is on Shoulder, as in Figma.
      const listbox = await open(page, "listbox");
      const shoulder = listbox.getByRole("option", { name: "Shoulder" });
      await shoulder.hover();
      await expect(shoulder).toBeFocused();
      element = listbox;
    } else {
      // "Select/invalid=true" → the field in the wrapper "field-true"; its children are the label
      // (named for its text), the trigger (named for its placeholder), and the description or the
      // error message (named for its text).
      const invalid = key!.slice("Select/invalid=".length);
      const field = page.locator(`[data-figma="field-${invalid}"] > [data-slot="select"]`);
      element = field;
      if (child !== undefined) {
        parent = field;
        element = field.getByRole("button");
        if (child === "body.part") element = field.locator("label");
        else if (child !== "Choose one") element = field.getByText(child, { exact: true });
        if (child === "Choose one") {
          await expect(element).toContainText(child);
          if (invalid === "true") {
            options = stripes;
            striped = element;
          }
        }
      }
    }

    await expectToMatchFigma(element, node, options);
    if (striped) await expectStripes(striped);
    if (parent) {
      // A child's place in its parent, from the parent's edge (the parent's padding counts).
      const [box, parentBox] = [await element.boundingBox(), await parent.boundingBox()];
      expect(box!.x - parentBox!.x, "x in the parent").toBeCloseTo(node.x, 0);
      expect(box!.y - parentBox!.y, "y in the parent").toBeCloseTo(node.y, 0);
    }
  });
}

// "Options" and its rows, their labels and the selected row's ✓: Back is selected and the pointer is
// on Shoulder, as in Figma. Each key is "Options > <row layer>[ > <child>[ > ✓]]", where the row's
// layer is named for its label, except the disabled one, which Figma names "Option" and labels "Knee".
// Figma's "Check" frame and its "✓" text are both the one ✓ span after the label.
test("Options", async ({ page }) => {
  await start(page);
  const listbox = await open(page, "listbox");
  const shoulder = listbox.getByRole("option", { name: "Shoulder" });
  await shoulder.hover();
  await expect(shoulder).toBeFocused();

  const column = listbox.locator(":scope > div");
  const labels: Record<string, string> = { Option: "Knee" };
  const tree = Object.fromEntries(Object.entries(nodes).filter(([key]) => key.split(" > ")[0] === "Options"));
  const locate: Record<string, Locator> = {};
  for (const key of Object.keys(tree)) {
    const [, layer, part] = key.split(" > ");
    if (layer === undefined) {
      locate[key] = column;
      continue;
    }
    const row = column.getByRole("option", { name: labels[layer] ?? layer, exact: true });
    if (part === undefined) locate[key] = row;
    else if (part === "Check") locate[key] = row.locator(":scope > span").nth(1);
    else locate[key] = row.locator(":scope > span").nth(0);
  }
  await expectPageToMatchFigma(tree as unknown as Record<string, FigmaPageNode>, locate);
});

test("Listbox: it opens below the trigger, spacing/1 (4px) away, and as wide as it", async ({ page }) => {
  await start(page);
  const trigger = page.locator('[data-figma="listbox"]').getByRole("button");
  const listbox = await open(page, "listbox");
  const [triggerBox, listboxBox] = [await trigger.boundingBox(), await listbox.boundingBox()];
  expect(listboxBox!.x).toBeCloseTo(triggerBox!.x, 0);
  expect(listboxBox!.y - (triggerBox!.y + triggerBox!.height)).toBeCloseTo(4, 0);
  expect(listboxBox!.width).toBeCloseTo(triggerBox!.width, 0);
});
