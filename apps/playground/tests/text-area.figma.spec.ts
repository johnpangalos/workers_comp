import { expect, test } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForFonts } from "./figma";
import { expectStripes, stripesChecked } from "./stripes";

// Every entry of the Figma "TextArea" component set against the rendered TextArea on the figma page:
// the values each is drawn with, exactly, in Figma's light mode and in its dark mode (the
// "TextArea / dark" frame, one instance per variant, against the page in the dark colour scheme).
// "state=…, invalid=…" is the field (the column of label row, textarea, foot and error message);
// "state=…, invalid=… > <text>" is one of its children, named for its text, whose x and y are its
// place in the field.
const modes = [
  { mode: "light", variants: loadFigmaNodes(new URL("../figma/text-area.json", import.meta.url)) },
  { mode: "dark", variants: loadFigmaNodes(new URL("../figma/text-area-dark.json", import.meta.url)) },
] as const;
const variants = modes[0].variants;

for (const { mode, variants } of modes) {
  for (const [name, node] of Object.entries(variants)) {
    // "state=hover, invalid=true > In your own words." → { state: "hover", invalid: "true" } and the child.
    const [key, child] = name.split(" > ");
    const { state, invalid } = Object.fromEntries(key!.split(", ").map((pair) => pair.split("=")));

    test(`${mode}: ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.goto("/text-area/figma");
      await page.addStyleTag({ content: "* { transition: none !important; }" });
      await waitForFonts(page);

      const field = page.locator(`[data-figma="${state}-${invalid}"] > div`);
      const textarea = field.getByRole("textbox");
      if (invalid === "true") await expect(textarea).toHaveAttribute("aria-invalid", "true");
      if (invalid === "false") await expect(textarea).not.toHaveAttribute("aria-invalid");

      // Put the textarea in the Figma state the way a person would.
      if (state === "hover") await textarea.hover();
      if (state === "focus") {
        // Tab to it, as a keyboard user does: a text field focused from script would match
        // :focus-visible anyway, so only real Tab presses show that keyboard focus draws the ring.
        const isFocused = () => textarea.evaluate((element) => element === document.activeElement);
        for (let presses = 0; presses < 20 && !(await isFocused()); presses++) {
          await page.keyboard.press("Tab");
        }
        await expect(textarea).toBeFocused();
        await expect(textarea).toHaveAttribute("data-focus-visible");
      }
      if (state === "readonly") await expect(textarea).toHaveAttribute("readonly");
      if (state === "disabled") await expect(textarea).toBeDisabled();

      if (child === undefined) {
        await expectToMatchFigma(field, node);
        return;
      }
      // The part the child is: the label row, the textarea (named for its placeholder), the foot
      // (named for its description) or the error message.
      // A valid field mounts no error message: read its text only when there is one, as
      // textContent would otherwise wait for it until the test times out.
      const alert = field.getByRole("alert");
      let alertText = "";
      if ((await alert.count()) > 0) alertText = (await alert.textContent()) ?? "";
      const parts = [
        {
          text: (await field.locator("label").evaluate((el) => el.firstChild?.textContent)) ?? "",
          element: field.locator("label"),
        },
        { text: (await textarea.getAttribute("placeholder")) ?? "", element: textarea },
        {
          text: (await field.locator('[id$="-description"]').textContent()) ?? "",
          element: field.locator('[id$="-description"]').locator(".."),
        },
        { text: alertText, element: alert },
      ];
      const part = parts.find(({ text }) => text === child);
      expect(part, `the field shows "${child}"`).toBeDefined();
      const element = part!.element;

      // Figma's error stripes are a layer export-node can't read; the textarea draws them as a
      // background, which expectStripes checks against the theme's roles.
      const stripes = (node.unmeasured ?? []).includes("Stripes");
      let unmeasured = {};
      if (stripes) unmeasured = { Stripes: stripesChecked };
      await expectToMatchFigma(element, node, { unmeasured });
      if (stripes) await expectStripes(element);
      // The part's place in the field, from the field's edge.
      const [box, fieldBox] = [await element.boundingBox(), await field.boundingBox()];
      expect(box!.x - fieldBox!.x, "x in the field").toBeCloseTo(node.x, 0);
      expect(box!.y - fieldBox!.y, "y in the field").toBeCloseTo(node.y, 0);
    });
  }
}

// Figma draws the placeholder as the textarea's text, so the measurement reads it as the textarea's
// colour. Check the placeholder itself is drawn in that colour too, and that typed text is the
// ink Figma draws the label in.
test("TextArea: the placeholder is drawn in Figma's text colour, and typed text in ink", async ({ page }) => {
  await page.goto("/text-area/figma");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForFonts(page);
  // Any CSS colour (oklch included) → "#rrggbb", as tests/figma.ts reads them.
  const colorOf = (state: string, pseudo: string | null) =>
    page.locator(`[data-figma="${state}-false"] textarea`).evaluate((el, pseudo) => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      context.fillStyle = getComputedStyle(el, pseudo).color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return "#" + [r!, g!, b!].map((c) => c.toString(16).padStart(2, "0")).join("");
    }, pseudo);
  const figmaText = (state: string) =>
    variants[`state=${state}, invalid=false > In your own words.`]!.label!.color;
  expect(await colorOf("default", "::placeholder")).toBe(figmaText("default"));
  expect(await colorOf("disabled", "::placeholder")).toBe(figmaText("disabled"));

  await page.locator('[data-figma="default-false"] textarea').click();
  await page.keyboard.type("Slipped on ice");
  // The count follows what was typed.
  await expect(page.locator('[data-figma="default-false"]').getByText("14 / 500")).toBeVisible();
  expect(await colorOf("default", null)).toBe(
    variants["state=default, invalid=false > what.happened"]!.label!.color,
  );
});
