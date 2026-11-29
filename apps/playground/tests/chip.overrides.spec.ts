import { expect, test, type Page } from "@playwright/test";

// /chip/overrides: className wins over the Chip's own styles, at rest and pressed, and the cases a
// chip has to survive (disabled, a long label, `as` a router link) keep its shape.
const radius = (page: Page, name: string) =>
  page
    .getByText(name, { exact: true })
    .evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

test.beforeEach(async ({ page }) => {
  await page.goto("/chip/overrides");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
});

test('className="rounded-none" overrides the Chip\'s corners, also while pressed', async ({ page }) => {
  expect(await radius(page, "Default")).toBe(16);
  expect(await radius(page, "Square")).toBe(0);
  expect(await radius(page, "Current square")).toBe(0);

  // Pressed, the Chip's own radius is the pressed one; the consumer's still wins.
  const press = async (name: string) => {
    const chip = page.getByRole("link", { name, exact: true });
    await chip.hover();
    await page.mouse.down();
    await expect(chip).toHaveAttribute("data-pressed");
  };
  await press("Default");
  expect(await radius(page, "Default")).toBe(8);
  await page.mouse.up();
  for (const name of ["Square", "Current square"]) {
    await press(name);
    expect(await radius(page, name)).toBe(0);
    await page.mouse.up();
  }
});

test("a disabled chip, held down, never takes the pressed shape or colour", async ({ page }) => {
  for (const [name, rest] of [
    ["Disabled", 16],
    ["Disabled current", 8],
  ] as const) {
    const chip = page.getByText(name, { exact: true });
    const before = await chip.evaluate((el) => getComputedStyle(el).backgroundColor);
    await chip.hover({ force: true });
    await page.mouse.down();
    await expect(chip).not.toHaveAttribute("data-pressed");
    await expect(chip).not.toHaveAttribute("data-hovered");
    expect(await radius(page, name)).toBe(rest);
    expect(await chip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(before);
    await page.mouse.up();
  }
});

test("a long label hugs on one line, wider than its column", async ({ page }) => {
  const chip = page.getByText("Thursday leftovers from the big Sunday roast", { exact: true });
  const box = (await chip.boundingBox())!;
  expect(box.height).toBe(32);
  expect(box.width).toBeGreaterThan(128);
});

test("`as` a router link renders the current chip's shape", async ({ page }) => {
  const chip = page.getByRole("link", { name: "Router" });
  await expect(chip).toHaveAttribute("href", "#router");
  await expect(chip).toHaveAttribute("aria-current", "true");
  expect(await radius(page, "Router")).toBe(8);
  expect((await chip.boundingBox())!.height).toBe(32);
});

test("a mouse click leaves no focus ring; Tab shows it", async ({ page }) => {
  await page.goto("/chip/figma");
  const chip = page.locator('[data-figma-chip="plain"] > a');
  const outline = () => chip.evaluate((el) => getComputedStyle(el).outlineStyle);

  await chip.click();
  await expect(chip).toBeFocused();
  await expect(chip).not.toHaveAttribute("data-focus-visible");
  expect(await outline()).toBe("none");

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(chip).toHaveAttribute("data-focus-visible");
  expect(await outline()).toBe("solid");
});
