import type { ElementType } from "react";
import { dataAttr } from "@comp0/core";
import { Link as Comp0Link, type LinkProps as Comp0LinkProps } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Link" component (Workers Comp Design System, page "Link", node 237:10): an
 * inline link in the Footnote style. The label is serif (`text-lg`, 18/28) in the link colour on a
 * square box with 2px of padding, which the box's negative margin takes back, so a Link in a line
 * of prose doesn't move its text or make the line taller. Figma's `state=hover` fills the box with
 * the link colour and turns the label to `on-link`, over 200ms; `state=focus` is a dotted brand
 * outline, 3px out, for keyboard focus only; `state=visited` is an `ink-2` label with a 1px
 * underline in the link colour, 4px down. Figma's `external=true` adds a mono `↗` after the label,
 * which is `external` here, with `data-external` for styles to select on. Its text property Label
 * is `children`.
 *
 * Behaviour comes from comp0's headless Link, which reports `data-hovered` and
 * `data-focus-visible` for the styles to select on. Give it `href` or `as` to make it a link a
 * keyboard can reach. With neither, it still renders an anchor (never a crash), but with no
 * `href` it isn't in the tab order and Enter does nothing. `disabled` removes the `href`, takes
 * the Link out of the tab order and stops clicks from firing `onClick`. A link activates on Enter
 * only, as native links do.
 *
 * A browser lets `:visited` change colours only, so the underline is always there, transparent,
 * and a visited link gives it the link colour.
 */
export type LinkProps<TElement extends ElementType = "a"> = Comp0LinkProps<TElement> & {
  /** Figma's `external=true`: a `↗` after the label, for a link that leaves the site. Off by default. */
  external?: boolean;
};

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

/**
 * `className` is appended as is, after the Link's own classes, so a consumer's Tailwind
 * utilities or plain CSS override them.
 */
export function Link<TElement extends ElementType = "a">({
  className,
  external = false,
  children,
  ...props
}: LinkProps<TElement>) {
  return (
    <Comp0Link
      {...(props as Comp0LinkProps<TElement>)}
      // Presence attribute: `data-external` when true, nothing otherwise.
      data-external={dataAttr(external)}
      // A flex row of the label and the arrow, centre-aligned, 4px apart. The 2px padding is
      // pulled back out by the margin. The colour fades over Figma's Smart Animate from default
      // to hover: 200ms on the cubic-bezier(0.4, 0, 0.2, 1) curve, Tailwind's ease-in-out. The
      // underline is always on and transparent, so that `:visited` (which can only change
      // colours) can show it; a hovered link keeps its `on-link` label, as Figma's hover does.
      className={[
        cx(`
          preflight -m-0.5 inline-flex items-center gap-1 p-0.5 font-serif text-lg font-normal text-link
          underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-200
          ease-in-out outline-none
          visited:decoration-link
          visited:not-data-hovered:text-ink-2
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          data-hovered:bg-link data-hovered:text-on-link
          motion-reduce:transition-none
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
      {external && (
        <span aria-hidden="true" className={cx(`font-mono text-sm font-normal`)}>
          ↗
        </span>
      )}
    </Comp0Link>
  );
}
