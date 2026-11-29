import { expect, test } from "@playwright/test";
import { expectToMatchFigma, loadFigmaNodes, waitForInter, type FigmaNode } from "./figma";

// Every variant of the Figma "Button" component set against the rendered Button: the values each
// is drawn with, exactly, in both of the Theme collection's modes. Light is the set itself
// (figma/button.json); dark is the "Button (dark)" frame's instances, one per variant, with the
// frame in the Dark mode (figma/button-dark.json), against the page in a dark colour scheme.
//
// A pressed variant draws its fill and edge on its "press" layer, the shape behind the label,
// which the export can't read as part of the button (`unmeasured: ["press"]`). That layer is
// exported on its own (figma/button-press.json, button-press-dark.json) and measured against the
// Button's press shape, the span behind its label, with its breathing stopped at rest.
const modes = [
  { mode: "light", colorScheme: "light", file: "button", press: "button-press" },
  { mode: "dark", colorScheme: "dark", file: "button-dark", press: "button-press-dark" },
] as const;

// Each variant's press layer, by the id of the layer in the component (an instance's copy ends in it).
const pressLayers: Record<string, string> = {
  filled: "249:771",
  outlined: "249:773",
  text: "249:775",
  destructive: "249:777",
};

for (const { mode, colorScheme, file, press } of modes) {
  const variants = loadFigmaNodes(new URL(`../figma/${file}.json`, import.meta.url));
  // The export keeps each node's Figma id, which FigmaNode leaves out.
  const shapes = Object.values(
    loadFigmaNodes(new URL(`../figma/${press}.json`, import.meta.url)),
  ) as (FigmaNode & {
    id: string;
  })[];

  for (const [name, node] of Object.entries(variants)) {
    // "variant=outlined, state=hover" → { variant: "outlined", state: "hover" }
    const { variant, state } = Object.fromEntries(name.split(", ").map((pair) => pair.split("=")));

    test(`${mode}: ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/button/figma");
      await page.addStyleTag({ content: "* { transition: none !important; animation: none !important; }" });
      await waitForInter(page);
      // The label is Crimson Pro, which waitForInter doesn't load: a test that measures before it
      // arrives measures the fallback serif, which is wider.
      await page.evaluate(async () => {
        await document.fonts.load("700 16px 'Crimson Pro'");
        await document.fonts.ready;
      });

      let index = 0;
      if (state === "disabled") index = 1;
      const button = page.locator(`button[data-variant="${variant}"]`).nth(index);
      if (state === "disabled") await expect(button).toBeDisabled();

      // Put the button in the Figma state the way a person would.
      if (state === "hover" || state === "active") await button.hover();
      if (state === "hover") await expect(button).toHaveAttribute("data-hovered");
      if (state === "active") {
        await page.mouse.down();
        await expect(button).toHaveAttribute("data-pressed");
      }
      if (state === "focus") {
        await page.keyboard.press("Tab"); // keyboard focus, so the focus ring shows
        await button.focus();
        await expect(button).toHaveAttribute("data-focus-visible");
      }

      const shape = button.locator("> span[aria-hidden]");
      let measured: FigmaNode = node;
      if (state === "active") {
        // The press layer is measured here, on its own, so it isn't left unmeasured.
        const { unmeasured, ...rest } = node;
        expect(unmeasured, "the pressed variant draws on its press layer").toEqual(["press"]);
        measured = rest;
        const layer = shapes.find((shape) => shape.id.endsWith(pressLayers[variant!]!));
        expect(layer, `${press}.json has ${variant}'s press layer`).toBeDefined();
        await expect(shape).toBeVisible();
        await expectToMatchFigma(shape, layer!);
      } else {
        // At rest, hovered, focused or disabled there is no press shape.
        await expect(shape).toBeHidden();
      }

      await expectToMatchFigma(button, measured);
    });
  }
}
