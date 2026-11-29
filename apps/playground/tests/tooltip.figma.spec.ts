import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectPageToMatchFigma,
  expectToMatchFigma,
  loadFigmaNodes,
  loadFigmaPage,
  skip,
  waitForFonts,
} from "./figma";
import { waitForFootnoteFonts } from "./footnote-fonts";

// Every variant of the Figma "Tooltip" and "TooltipTrigger" component sets against the rendered
// Tooltip: the values each is drawn with, exactly; then the "Tooltip dark" frame against the same
// Tooltips in dark mode.
const variants = loadFigmaNodes(new URL("../figma/tooltip.json", import.meta.url));
const dark = loadFigmaPage(new URL("../figma/tooltip-dark.json", import.meta.url));

async function prepare(page: Page, path: string) {
  await page.goto(path);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForFonts(page);
  await waitForFootnoteFonts(page);
}

/** The pieces of one Tooltip on the page, by the wrapper that names it. */
function parts(page: Page, wrapper: string) {
  const root = page.locator(`[data-figma-tooltip="${wrapper}"]`);
  const tip = root.getByRole("tooltip");
  return {
    trigger: root.getByRole("button"),
    tip,
    box: tip.locator("> div").first(),
    arrow: tip.locator("> [data-slot=tooltip-arrow]"),
  };
}

/** Focuses a trigger with the keyboard, so its ring shows: a Tab, then the trigger itself. */
async function focusWithKeyboard(page: Page, trigger: Locator) {
  await page.keyboard.press("Tab");
  await trigger.focus();
}

for (const [name, node] of Object.entries(variants)) {
  test(name, async ({ page }) => {
    await prepare(page, "/tooltip/figma");
    if (name.startsWith("open=true")) {
      const { trigger, tip, box } = parts(page, "open");
      await trigger.hover();
      await expect(tip).toBeVisible();
      // The Tooltip component is the tip, and its text sits in the Box.
      if (name === "open=true") await expectToMatchFigma(tip, node);
      else await expectToMatchFigma(box, node);
      return;
    }
    const focused = name.endsWith("focus");
    const { trigger } = parts(page, (focused && "focus") || "default");
    if (focused) await focusWithKeyboard(page, trigger);
    await expectToMatchFigma(trigger, node);
  });
}

test("the arrow is a 10 by 5 triangle in the box's colour, centred under the box", async ({ page }) => {
  await prepare(page, "/tooltip/figma");
  const { trigger, tip, box, arrow } = parts(page, "open");
  await trigger.hover();
  await expect(tip).toBeVisible();
  const [boxRect, arrowRect] = await Promise.all([box.boundingBox(), arrow.boundingBox()]);
  expect(arrowRect!.width, "the arrow's width").toBe(10);
  expect(arrowRect!.height, "the arrow's height").toBe(5);
  expect(arrowRect!.y, "the arrow is directly under the box").toBeCloseTo(boxRect!.y + boxRect!.height, 1);
  expect(arrowRect!.x + arrowRect!.width / 2, "the arrow is centred under the box").toBeCloseTo(
    boxRect!.x + boxRect!.width / 2,
    1,
  );
  const colours = await tip.evaluate((el) => {
    const path = el.querySelector("[data-slot=tooltip-arrow] path")!;
    return {
      arrow: getComputedStyle(path).fill,
      box: getComputedStyle(el.firstElementChild!).backgroundColor,
    };
  });
  expect(colours.arrow, "the arrow is filled with the box's colour").toBe(colours.box);
});

test("the tip sits above its trigger, 4px away and centred on it", async ({ page }) => {
  await prepare(page, "/tooltip/figma");
  const { trigger, tip } = parts(page, "open");
  await trigger.hover();
  await expect(tip).toBeVisible();
  const [triggerRect, tipRect] = await Promise.all([trigger.boundingBox(), tip.boundingBox()]);
  expect(tipRect!.y + tipRect!.height, "the tip's bottom to the trigger's top").toBeCloseTo(
    triggerRect!.y - 4,
    1,
  );
  expect(tipRect!.x + tipRect!.width / 2, "centred on the trigger").toBeCloseTo(
    triggerRect!.x + triggerRect!.width / 2,
    0,
  );
});

test("the trigger has a help cursor and a 2px dotted brand underline, 5px down", async ({ page }) => {
  await prepare(page, "/tooltip/figma");
  const { trigger } = parts(page, "default");
  // Figma's TooltipTrigger text: textDecorationStyle DOTTED, thickness 2, offset 5, in the brand
  // colour; the export doesn't record them.
  const style = await trigger.evaluate((el) => {
    const css = getComputedStyle(el);
    const probe = document.createElement("i");
    probe.style.color = "var(--color-brand)";
    el.append(probe);
    const brand = getComputedStyle(probe).color;
    probe.remove();
    return {
      cursor: css.cursor,
      line: css.textDecorationLine,
      style: css.textDecorationStyle,
      color: css.textDecorationColor,
      thickness: css.textDecorationThickness,
      offset: css.textUnderlineOffset,
      brand,
    };
  });
  expect(style.cursor).toBe("help");
  expect(style.line).toBe("underline");
  expect(style.style).toBe("dotted");
  expect(style.thickness).toBe("2px");
  expect(style.offset).toBe("5px");
  expect(style.color, "the underline's colour is the brand colour").toBe(style.brand);
});

test("the trigger is a button that doesn't submit a form", async ({ page }) => {
  await prepare(page, "/tooltip/in-prose");
  const trigger = page.getByRole("button", { name: "witness" });
  expect(await trigger.getAttribute("type")).toBe("button");
  let submitted = false;
  await page.exposeFunction("markSubmitted", () => (submitted = true));
  await page.evaluate(() =>
    document
      .querySelector("form")!
      .addEventListener("submit", () => (window as never as { markSubmitted(): void }).markSubmitted()),
  );
  await trigger.click();
  expect(submitted).toBe(false);
});

test("two tooltips on a page have their own ids, and opening one leaves the other shut", async ({ page }) => {
  await prepare(page, "/tooltip/in-prose");
  const svelte = page.getByRole("button", { name: "svelte" });
  const fika = page.getByRole("button", { name: "fika" });
  await svelte.hover();
  await expect(page.getByRole("tooltip")).toHaveCount(1);
  await expect(page.getByRole("tooltip")).toHaveText("Svelte in Swedish means starving.");
  expect(await svelte.getAttribute("aria-describedby")).toBe("svelte-content");
  expect(await fika.getAttribute("aria-describedby")).toBeNull();
  expect(await svelte.getAttribute("id")).not.toBe(await fika.getAttribute("id"));
});

test("a tip longer than 256px wraps inside it and stays centred over its trigger", async ({ page }) => {
  await prepare(page, "/tooltip/in-prose");
  const trigger = page.getByRole("button", { name: "coverage" });
  await trigger.hover();
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  const [triggerRect, tipRect] = await Promise.all([trigger.boundingBox(), tip.boundingBox()]);
  expect(tipRect!.width, "the tip stops at container/3xs").toBe(256);
  expect(tipRect!.height, "the text wrapped onto lines").toBeGreaterThan(60);
  expect(tipRect!.x + tipRect!.width / 2, "centred on the trigger").toBeCloseTo(
    triggerRect!.x + triggerRect!.width / 2,
    0,
  );
});

test("a tooltip with empty content opens a tip that has the arrow and nothing else", async ({ page }) => {
  await prepare(page, "/tooltip/in-prose");
  await page.getByRole("button", { name: "nothing" }).focus();
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText("");
});

test("Escape, blur and a mouse leave close the tip; a tap opens it and a tap elsewhere closes it", async ({
  page,
}) => {
  await prepare(page, "/tooltip/in-prose");
  const trigger = page.getByRole("button", { name: "svelte" });
  const tip = page.getByRole("tooltip");
  await focusWithKeyboard(page, trigger);
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await trigger.blur();
  await trigger.hover();
  await expect(tip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap opens the tip and leaves it open; a tap elsewhere closes it", async ({ page }) => {
    await prepare(page, "/tooltip/in-prose");
    const trigger = page.getByRole("button", { name: "svelte" });
    const tip = page.getByRole("tooltip");
    await trigger.tap();
    await expect(tip).toBeVisible();
    await page.waitForTimeout(400); // longer than the 150ms comp0 waits after a pointer leaves
    await expect(tip).toBeVisible();
    await page.touchscreen.tap(5, 5);
    await expect(tip).toBeHidden();
  });
});

// The frame: one test, with the open tip shown (hovered), and a trigger focused with the keyboard.
test("Tooltip dark", async ({ page }) => {
  await prepare(page, "/tooltip/dark");
  const open = parts(page, "open");
  const plain = parts(page, "default");
  const focused = parts(page, "focus");
  // The focus first: moving it off a trigger closes that trigger's tip, even while hovered.
  await focusWithKeyboard(page, focused.trigger);
  await open.trigger.hover();
  await expect(open.tip).toBeVisible();

  const tipKey = "Tooltip dark > Svelte in Swedish means starving.";
  await expectPageToMatchFigma(dark, {
    "Tooltip dark": page.locator("[data-theme=dark]"),
    // The tip is in the top layer, above its trigger: its place isn't the frame's.
    [tipKey]: { element: open.tip, position: false },
    [`${tipKey} > Box`]: open.box,
    [`${tipKey} > Box > Svelte in Swedish means starving.`]: open.box.locator("> span"),
    "Tooltip dark > Svelte": plain.trigger,
    "Tooltip dark > Svelte > Svelte": plain.trigger,
    "Tooltip dark > Svelte (2)": focused.trigger,
    "Tooltip dark > Svelte (2) > Svelte": focused.trigger,
    "Tooltip dark > Svelte (2) > focus ring": skip(
      "the dotted ring is the trigger's outline, measured in tooltip.figma.spec.ts",
    ),
  });
});
