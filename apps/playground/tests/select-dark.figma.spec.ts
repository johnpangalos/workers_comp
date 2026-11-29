import { expect, test, type Locator } from "@playwright/test";
import { expectPageToMatchFigma, loadFigmaPage } from "./figma";
import { waitForSelectFonts } from "./select-fonts";
import { expectStripes } from "./stripes";

// Figma's "Select dark" frame (the Select in the Dark mode) against the page "/select/figma-dark",
// which renders it inside `data-theme="dark"`: every frame, instance and text of the export, and
// each one's place in its parent.
const nodes = loadFigmaPage(new URL("../figma/select-dark.json", import.meta.url));

test("Select dark", async ({ page }) => {
  await page.goto("/select/figma-dark");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForSelectFonts(page);

  const fields = (invalid: string) => page.locator(`[data-figma="field-${invalid}"]`);
  const [valid, invalid] = [fields("false"), fields("true")];
  // The open trigger and the listbox are one Select, opened with a click, Back selected and the
  // pointer on Shoulder, as in Figma.
  const select = page.locator('[data-figma="open"]');
  const trigger = select.getByRole("button");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const listbox = page.getByRole("listbox");
  await expect(listbox).toBeVisible();
  const shoulder = listbox.getByRole("option", { name: "Shoulder" });
  await shoulder.hover();
  await expect(shoulder).toBeFocused();

  const column = listbox.locator(":scope > div");
  const row = (name: string) => column.getByRole("option", { name, exact: true });
  // A row's label is its first span; the selected row's ✓ (Figma's "Check" frame and its "✓" text,
  // one element here) is the second.
  const label = (name: string) => row(name).locator(":scope > span").nth(0);
  const check = (name: string) => row(name).locator(":scope > span").nth(1);
  const field = (root: Locator) => ({
    label: root.locator("label"),
    trigger: root.getByRole("button"),
    // The last span of a trigger is Figma's "Caret".
    caret: root.getByRole("button").locator(":scope > span").last(),
  });
  const [one, two] = [field(valid), field(invalid)];
  const description = valid.getByText("Where the injury is.", { exact: true });
  const error = invalid.getByText("Choose the injured body part.", { exact: true });

  await expectPageToMatchFigma(nodes, {
    "Select dark": page.locator('[data-figma="dark"]'),
    // The valid field: label, trigger and description.
    "Select dark > body.part": valid,
    "Select dark > body.part > Label": one.label,
    "Select dark > body.part > Label > body.part": one.label.locator(":scope > span"),
    "Select dark > body.part > Choose one": one.trigger,
    "Select dark > body.part > Choose one > Choose one": one.trigger.locator(":scope > span").nth(0),
    "Select dark > body.part > Choose one > Caret": one.caret,
    // Figma's "Description" frame and its text are one element here: the description is the text.
    "Select dark > body.part > Description": description,
    "Select dark > body.part > Description > Where the injury is.": description,
    // The invalid field: label with its ×, trigger and error message.
    "Select dark > body.part (2)": invalid,
    "Select dark > body.part (2) > Label": two.label,
    "Select dark > body.part (2) > Label > body.part": two.label.locator(":scope > span").nth(0),
    "Select dark > body.part (2) > Label > ×": two.label.locator(":scope > span").nth(1),
    "Select dark > body.part (2) > Choose one": two.trigger,
    "Select dark > body.part (2) > Choose one > Choose one": two.trigger.locator(":scope > span").nth(0),
    "Select dark > body.part (2) > Choose one > Caret": two.caret,
    "Select dark > body.part (2) > Error message": error,
    "Select dark > body.part (2) > Error message > Choose the injured body part.": error,
    // The open trigger: Figma's "Lower back" is a fixed-width text, so the value "Back" stands in
    // for it (same box, same type).
    "Select dark > Lower back": trigger,
    "Select dark > Lower back > Lower back": trigger.locator(":scope > span").nth(0),
    "Select dark > Lower back > Caret": trigger.locator(":scope > span").last(),
    // Figma draws the listbox in the column's flow, 24px under the trigger. The real popover opens
    // out of the flow, 4px under the trigger (select.figma.spec.ts checks that), so where it sits in
    // the column can't be compared; its size, frame and everything inside it still are.
    "Select dark > Listbox": { element: listbox, position: false },
    "Select dark > Listbox > Options": column,
    "Select dark > Listbox > Options > Head": row("Head"),
    "Select dark > Listbox > Options > Head > Head": label("Head"),
    "Select dark > Listbox > Options > Back": row("Back"),
    "Select dark > Listbox > Options > Back > Back": label("Back"),
    "Select dark > Listbox > Options > Back > Check": check("Back"),
    "Select dark > Listbox > Options > Back > Check > ✓": check("Back"),
    "Select dark > Listbox > Options > Shoulder": row("Shoulder"),
    "Select dark > Listbox > Options > Shoulder > Shoulder": label("Shoulder"),
    "Select dark > Listbox > Options > Hand": row("Hand"),
    "Select dark > Listbox > Options > Hand > Hand": label("Hand"),
    "Select dark > Listbox > Options > Option": row("Knee"),
    "Select dark > Listbox > Options > Option > Knee": label("Knee"),
  });
  // The invalid trigger's stripes, which the export doesn't list and so can't measure, in dark.
  await expectStripes(two.trigger);
});
