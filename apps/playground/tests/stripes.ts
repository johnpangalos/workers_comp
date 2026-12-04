import { expect, type Locator } from "@playwright/test";

/**
 * The invalid underline (`underline-stripes` in the ui theme): 3px of `error` and `hazard-ink`
 * stripes at 120 degrees, 6px each, along the bottom of the box. Figma draws them as a "Stripes"
 * rectangle with a hard-stop gradient that export-node can't read (it lists the layer in
 * `unmeasured`), so a spec checks them here, against the theme's roles where `element` is: the
 * angle, the band widths, both colours, and the 3px strip at the bottom. Pass
 * `{ unmeasured: { Stripes: stripesChecked } }` to expectToMatchFigma for the same entry.
 */
export async function expectStripes(element: Locator) {
  const drawn = await element.evaluate((el) => {
    const style = getComputedStyle(el);
    // The roles as the element resolves them, in the form the gradient is serialised in.
    const probe = document.createElement("span");
    el.parentElement!.append(probe);
    const resolve = (role: string) => {
      probe.style.color = `var(--color-${role})`;
      return getComputedStyle(probe).color;
    };
    const roles = { error: resolve("error"), hazardInk: resolve("hazard-ink") };
    probe.remove();
    return {
      image: style.backgroundImage,
      size: style.backgroundSize,
      position: `${style.backgroundPositionX} ${style.backgroundPositionY}`,
      repeat: style.backgroundRepeat,
      roles,
    };
  });
  const { error, hazardInk } = drawn.roles;
  expect
    .soft(drawn.image, "stripes: 6px of error, then 6px of hazard-ink, at 120 degrees")
    .toBe(
      `repeating-linear-gradient(120deg, ${error} 0px, ${error} 6px, ${hazardInk} 6px, ${hazardInk} 12px)`,
    );
  expect.soft(drawn.size, "stripes: the full width, 3px tall").toBe("100% 3px");
  expect.soft(drawn.position, "stripes: along the bottom").toBe("50% 100%");
  expect.soft(drawn.repeat, "stripes: drawn once").toBe("no-repeat");
}

/** The reason to pass expectToMatchFigma for the "Stripes" layer that expectStripes checks. */
export const stripesChecked =
  "the error stripes are a gradient export-node can't read; expectStripes checks them";
