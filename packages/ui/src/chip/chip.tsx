import type { ElementType } from "react";
import { dataAttr } from "@comp0/core";
import { Link, type LinkProps } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Chip" component (Workers Comp Design System, page "Chip", node 39:15): the
 * Footnote style's link to a section, as in a day strip. A square box with a 1px border and a
 * serif label.
 * `muted` is Figma's `muted=true`, the day you're out: a lighter rule and label.
 * `current` is `current=true`, the section you're in: a brand fill, a check before the label, and
 * `aria-current` on the link. Both together are a brand-wash fill with a brand border and label.
 * `disabled` is Figma's `state=disabled`: no fill, a dashed border and a quiet label, whatever
 * the other two say; a current chip keeps its check.
 *
 * Hover (Figma's `state=hover`) changes the fill, and a keyboard focus draws a dotted outline.
 * There is no pressed state and no transition: the design has no springs or lifts.
 *
 * Behaviour comes from comp0's headless Link, which reports `data-hovered`, `data-focus-visible`
 * and `data-disabled` for the styles to select on. Give it `href` or `as` to make it a link a
 * keyboard can reach. With neither, it still renders an anchor (never a crash), but with no
 * `href` it isn't in the tab order and Enter does nothing. `disabled` removes the `href` (not a
 * router link's own `to`, though its clicks are still stopped), takes the Chip out of the tab
 * order and stops `onClick` and `onKeyDown` from firing. A link activates on Enter
 * only, as native links do.
 */
export type ChipProps<TElement extends ElementType = "a"> = LinkProps<TElement> & {
  /** The day you're out: the muted border and label colours. Off by default, as in Figma. */
  muted?: boolean;
  /** The section you're in: the brand fill, a check and `aria-current="true"`. Off by default. */
  current?: boolean;
};

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

/**
 * `className` is appended as is, after the Chip's own classes, so a consumer's Tailwind
 * utilities or plain CSS override them.
 */
export function Chip<TElement extends ElementType = "a">({
  className,
  muted = false,
  current = false,
  disabled,
  "aria-current": ariaCurrent,
  onKeyDown,
  children,
  ...props
}: ChipProps<TElement>) {
  // The colours' tone: Figma's four combinations of muted and current, or disabled, which wins.
  let tone = "default";
  if (muted) tone = "muted";
  if (current) tone = "current";
  if (muted && current) tone = "muted-current";
  if (disabled) tone = "disabled";
  return (
    <Link
      {...(props as LinkProps<TElement>)}
      // comp0's Link passes a consumer's onKeyDown through even when disabled; nothing fires then.
      onKeyDown={(!disabled && onKeyDown) || undefined}
      disabled={disabled}
      // Presence attributes: `data-muted` / `data-current` when true, nothing otherwise.
      data-muted={dataAttr(muted)}
      data-current={dataAttr(current)}
      data-tone={tone}
      // A consumer's own aria-current (e.g. "location") wins over the one `current` sets.
      aria-current={ariaCurrent ?? ((current && "true") || undefined)}
      // The colours select on `data-tone`, which is always one of five values, and on hover
      // within it, so no two rules that set the same property match at once, except a tone and
      // its own hover, where the hover's rule is the more specific. The border is always on, so
      // Figma's 4px and 12px padding lose its 1px (the stroke isn't in Figma's layout).
      className={[
        cx(`
          preflight inline-flex items-center gap-1.5 border px-2.75 py-0.75 font-serif text-base font-normal
          whitespace-nowrap outline-none
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          data-[tone=current]:border-brand data-[tone=current]:bg-brand data-[tone=current]:text-on-brand
          data-[tone=current]:data-hovered:border-brand-hi data-[tone=current]:data-hovered:bg-brand-hi
          data-[tone=default]:border-ink data-[tone=default]:bg-paper data-[tone=default]:text-ink
          data-[tone=default]:data-hovered:bg-wash
          data-[tone=disabled]:border-dashed data-[tone=disabled]:border-ink-3
          data-[tone=disabled]:bg-transparent data-[tone=disabled]:text-ink-3
          data-[tone=muted]:border-rule data-[tone=muted]:bg-paper data-[tone=muted]:text-ink-2
          data-[tone=muted]:data-hovered:bg-wash
          data-[tone=muted-current]:border-brand data-[tone=muted-current]:bg-brand-wash
          data-[tone=muted-current]:text-brand
          data-[tone=muted-current]:data-hovered:bg-wash
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {current && (
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={cx("size-3 shrink-0 fill-none stroke-current stroke-2")}
        >
          <path d="M2 6.5 5 9.5 10 2.5" strokeLinecap="square" />
        </svg>
      )}
      {children}
    </Link>
  );
}
