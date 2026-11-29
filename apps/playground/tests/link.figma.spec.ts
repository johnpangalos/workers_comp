import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectPageToMatchFigma,
  expectToMatchFigma,
  loadFigmaNodes,
  loadFigmaPage,
  skip,
  waitForInter,
} from "./figma";
import { waitForFootnoteFonts } from "./footnote-fonts";

// Every variant of the Figma "Link" component set against the rendered Link: the values each is
// drawn with, exactly; then the "Link dark" frame against the same Links in dark mode.
//
// A visited link can't be measured with the values the browser reports: getComputedStyle answers
// as if no link had been visited, so that a page can't read the user's history. A visited Link
// is measured by what is painted instead: the pixels of its screenshot.
const variants = loadFigmaNodes(new URL("../figma/link.json", import.meta.url));
const dark = loadFigmaPage(new URL("../figma/link-dark.json", import.meta.url));

async function prepare(page: Page, path: string) {
  await page.goto(path);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  await waitForInter(page);
  await waitForFootnoteFonts(page);
}

/** Goes to a URL, so that a link to it is a visited link, and then to the page itself. */
async function prepareVisited(page: Page, path: string) {
  await page.goto(`${path}#visited`);
  await page.goto(path);
  await page.reload();
  await prepare(page, path);
}

/** Puts the link in the state Figma draws it in: hovered, or focused with the keyboard. */
async function enter(link: Locator, page: Page, state: string) {
  if (state === "hover") await link.hover();
  if (state === "focus") {
    await page.keyboard.press("Tab"); // keyboard focus, so the focus ring shows
    await link.focus();
  }
}

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/**
 * What a screenshot of the link paints, by colour: how many pixels are within 2 of the label's
 * colour, how many are within 2 of the underline's (the link colour), and how many of those are
 * outside the rows that hold the underline (the label drawn in the link colour). The visited
 * link's label is `ink-2` and its underline the link colour, so a visited link has
 * the first, and the second only in rows that run across the link.
 */
async function paintedColours(link: Locator, label: string, underline: string) {
  const png = (await link.screenshot()).toString("base64");
  return link.page().evaluate(
    async ([data, labelColor, underlineColor]) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      context.drawImage(bitmap, 0, 0);
      const { data: pixels, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const near = (i: number, color: number[]) =>
        [0, 1, 2].every((c) => Math.abs(pixels[i + c]! - color[c]!) <= 2);
      let labelPixels = 0;
      let underlinePixels = 0;
      let underlineOutsideRows = 0;
      for (let y = 0; y < height; y++) {
        let inRow = 0;
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          if (near(i, labelColor!)) labelPixels++;
          if (near(i, underlineColor!)) inRow++;
        }
        underlinePixels += inRow;
        // A row of the underline runs across the box; a row of glyphs has a few pixels of it at most.
        if (inRow < width / 2) underlineOutsideRows += inRow;
      }
      return { labelPixels, underlinePixels, underlineOutsideRows, width, height };
    },
    [png, rgb(label), rgb(underline)] as const,
  );
}

/**
 * Makes the browser treat the link as visited, with its DevTools' "force element state". Only for
 * a browser that keeps no history, so that no link is ever visited on its own.
 */
async function forceVisited(link: Locator) {
  const page = link.page();
  await link.evaluate((el) => el.setAttribute("data-force-visited", ""));
  const client = await page.context().newCDPSession(page);
  await client.send("DOM.enable");
  await client.send("CSS.enable");
  const { root } = await client.send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await client.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "[data-force-visited]",
  });
  await client.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["visited"] });
}

/**
 * A visited link: its label in `label`'s colour, its underline in `underline`'s, and no other
 * colour. The page has been to the link's URL, so a browser with a history paints it visited. A
 * headless Chromium keeps none (its profile has no History), so there nothing is ever visited
 * and the link is forced to `:visited`; that paints the label's colour but not a text decoration's,
 * so the underline is checked only where the page's own history painted it, and noted where not.
 */
async function expectVisitedPaint(link: Locator, label: string, underline: string) {
  let painted = await paintedColours(link, label, underline);
  for (let i = 0; i < 10 && painted.labelPixels === 0; i++) {
    await link.page().waitForTimeout(100); // visited painting can lag the navigation
    painted = await paintedColours(link, label, underline);
  }
  const fromHistory = painted.labelPixels > 0;
  if (!fromHistory) {
    await forceVisited(link);
    await expect
      .poll(async () => (await paintedColours(link, label, underline)).labelPixels, {
        message: "the forced :visited label is painted",
        timeout: 5000,
      })
      .toBeGreaterThan(0);
    painted = await paintedColours(link, label, underline);
    test.info().annotations.push({
      type: "figma: not measured",
      description:
        "the visited underline: this browser keeps no history, and a forced :visited paints no text-decoration-color",
    });
  }
  expect(painted.labelPixels, "pixels in the visited label colour").toBeGreaterThan(20);
  expect(painted.underlineOutsideRows, "the link colour is only the underline, not the label").toBe(0);
  expect(painted.labelPixels, "the label's colour is the dominant one").toBeGreaterThan(
    painted.underlinePixels,
  );
  if (fromHistory) {
    expect(painted.underlinePixels, "pixels in the underline's colour").toBeGreaterThanOrEqual(20);
  }
}

for (const [name, node] of Object.entries(variants)) {
  // "external=false, state=hover" → external "false", state "hover".
  const { external, state } = Object.fromEntries(name.split(", ").map((pair) => pair.split("=")));

  test(name, async ({ page }) => {
    if (state === "visited") await prepareVisited(page, "/link/figma");
    else await prepare(page, "/link/figma");

    const link = page.locator(`[data-figma-link="${external}-${state}"] > a`);
    await enter(link, page, state!);
    if (state !== "visited") {
      await expectToMatchFigma(link, node);
      return;
    }
    // Everything but two things is compared as Figma has it. getComputedStyle can't see :visited,
    // so for this visited entry only, the expectation takes what the browser reports for the
    // unvisited link in place of Figma's two visited-only values: the label colour (ink-2), and
    // the underline (Figma draws it in the link colour; unvisited, it is transparent, so "none").
    // Both are checked instead from the painted pixels by expectVisitedPaint below: the label's
    // colour, and the underline's where the browser can paint it.
    await expectToMatchFigma(link, {
      ...node,
      label: { ...node.label!, color: await unvisitedColor(link), textDecoration: "none" },
    });
    await expectVisitedPaint(link, node.label!.color, "#ca3500");
  });
}

/** The colour the browser reports for a link's label: the unvisited one, whatever is painted. */
async function unvisitedColor(link: Locator) {
  return link.evaluate((el) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    context.fillStyle = getComputedStyle(el).color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return "#" + [r!, g!, b!].map((c) => c.toString(16).padStart(2, "0")).join("");
  });
}

// The frame: each of the eight Links is measured in its own test, in the state Figma draws it in
// (one can be hovered, and one focused, at a time), with the frame; the rest of the page's entries
// are the other tests'.
const frame = "Link dark";
const anchors = Object.entries(dark)
  .filter(([, node]) => node.type === "INSTANCE")
  .map(([key, node]) => ({ key, variant: (node as { variant: string }).variant }));

anchors.forEach(({ key, variant }, index) => {
  const { external, state } = Object.fromEntries(variant.split(", ").map((pair) => pair.split("=")));

  test(`${frame}, ${variant}`, async ({ page }) => {
    if (state === "visited") await prepareVisited(page, "/link/dark");
    else await prepare(page, "/link/dark");

    const anchor = page.locator(`[data-figma-link-dark] > div:nth-child(${index + 1}) > a`);
    const href = (state === "visited" && "/link/dark#visited") || "/link/dark#unvisited";
    expect(await anchor.getAttribute("href"), "the href this link is checked by").toBe(href);
    await enter(anchor, page, state!);

    const locate: Parameters<typeof expectPageToMatchFigma>[1] = {};
    for (const entry of Object.keys(dark)) {
      locate[entry] = skip(`measured in the test of ${key}`);
    }
    locate[frame] = page.locator("[data-figma-link-dark]");
    locate[key] = anchor;
    locate[`${key} > Link`] = anchor.locator("> span:not([aria-hidden])");
    if (external === "true") locate[`${key} > ↗`] = anchor.locator("> span[aria-hidden]");
    if (state === "focus") {
      locate[`${key} > focus ring`] = skip(
        "the dotted ring is the link's outline, measured in link.figma.spec.ts",
      );
    }
    if (state === "visited") {
      locate[`${key} > Link`] = skip("a visited label's colour is checked from the painted pixels");
      if (external === "true")
        locate[`${key} > ↗`] = skip("a visited arrow's colour is checked from the painted pixels");
    }
    await expectPageToMatchFigma(dark, locate);

    if (state === "visited") await expectVisitedPaint(anchor, "#d6d3d1", "#ff8904");
  });
});

// In prose, and in the hostile cases.
test("in a line of prose, a Link moves neither the words around it nor the line's height", async ({
  page,
}) => {
  await prepare(page, "/link/in-prose");
  const paragraph = page.locator("[data-prose]");
  const withLinks = await paragraph.boundingBox();
  // The same paragraph with each link's own box shrunk to its text: the 2px of padding and the
  // negative margin cancel, so the line count and height must be the same as for plain text.
  await paragraph.evaluate((el) => {
    for (const link of el.querySelectorAll("a")) {
      const span = document.createElement("span");
      span.textContent = link.textContent;
      link.replaceWith(span);
    }
  });
  const plain = await paragraph.boundingBox();
  expect(withLinks!.height, "the paragraph's height").toBe(plain!.height);
});

test("an external Link with a long label in a narrow column wraps inside it", async ({ page }) => {
  await prepare(page, "/link/in-prose");
  const link = page.locator("[data-narrow]");
  const column = link.locator("..");
  const [linkRect, columnRect] = await Promise.all([link.boundingBox(), column.boundingBox()]);
  expect(linkRect!.x + linkRect!.width, "the link stays inside its column").toBeLessThanOrEqual(
    columnRect!.x + columnRect!.width + 1,
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, "the page scrolls sideways").toBeLessThanOrEqual(0);
  await expect(link.locator("[aria-hidden]")).toHaveText("↗");
});

test("a Link with no href is not in the tab order, and a disabled one isn't either", async ({ page }) => {
  await prepare(page, "/link/in-prose");
  const draft = page.getByText("Draft", { exact: true });
  const off = page.getByText("Off", { exact: true });
  expect(await draft.getAttribute("href")).toBeNull();
  expect(await off.getAttribute("href")).toBeNull();
  const stops: string[] = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => document.activeElement?.textContent ?? ""));
  }
  expect(stops).not.toContain("Draft");
  expect(stops).not.toContain("Off");
});
