import type { ElementType } from "react";
import { dataAttr, mergeProps, usePress } from "@comp0/core";
import { Link, type LinkProps } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Chip" component (Workers Comp Design System, page "Chip", node 39:15): a
 * morphing, toggle-like chip for a section link, as in a day strip. A medium label sits on a
 * filled container. Off (`current=false`) it is a tonal pill; `current` (`current=true`, the
 * section you're in) is a squarer, filled chip with `aria-current` on the link. `muted` is
 * Figma's `muted=true`, the day you're out: the same shapes in stone instead of fuchsia.
 *
 * Hover and pressed (Figma's `state=hover` and `state=pressed`) each darken the fill a step, and a
 * press springs the corners squarer: from the pill to radius/lg off, from radius/lg to radius/md
 * when current. comp0's Link has no pressed state, so the Chip takes `usePress` from `@comp0/core`
 * and reports `data-pressed` for the styles to select on.
 *
 * Behaviour comes from comp0's headless Link, which reports `data-hovered`,
 * `data-focus-visible` and `data-disabled` for the styles to select on. Give it `href` or `as` to
 * make it a link a keyboard can reach. With neither, it still renders an anchor (never a crash),
 * but with no `href` it isn't in the tab order and Enter does nothing. `disabled` removes the
 * `href`, takes the Chip out of the tab order, stops clicks from firing `onClick` and never shows
 * hovered or pressed.
 */
export type ChipProps<TElement extends ElementType = "a"> = LinkProps<TElement> & {
  /** The day you're out: the stone fill and label colours. Off by default, as in Figma. */
  muted?: boolean;
  /** The section you're in: the squarer, filled chip and `aria-current="true"`. Off by default. */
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
  children,
  ...props
}: ChipProps<TElement>) {
  const { pressProps, isPressed } = usePress({ disabled: Boolean(disabled) });
  // The Chip is always a link (comp0's Link gives it role="link", whatever `as` renders), and a
  // link activates on Enter only, so Space doesn't press it.
  const onKeyDown: typeof pressProps.onKeyDown = (event) => {
    if (event.key === " ") return;
    pressProps.onKeyDown?.(event);
  };
  // The colours' tone: Figma's four combinations of muted and current.
  let tone = "default";
  if (muted) tone = "muted";
  if (current) tone = "current";
  if (muted && current) tone = "muted-current";
  return (
    <Link
      // A consumer's handlers run first; the press handlers chain after them.
      {...(mergeProps(props, { ...pressProps, onKeyDown }) as LinkProps<TElement>)}
      disabled={disabled}
      // Presence attributes: `data-muted` / `data-current` / `data-pressed` when true, nothing otherwise.
      data-muted={dataAttr(muted)}
      data-current={dataAttr(current)}
      data-pressed={dataAttr(isPressed)}
      data-tone={tone}
      // A consumer's own aria-current (e.g. "location") wins over the one `current` sets.
      aria-current={ariaCurrent ?? ((current && "true") || undefined)}
      // The colours select on `data-tone`, which is always one of four values, and on the state
      // within it: pressed, or hovered and not pressed. So no two rules that set the same property
      // match at once, except a tone and its own state, where the state's rule is the more
      // specific. Nothing depends on the order of the stylesheet. Hover and press also select on
      // `not-data-disabled`, so a disabled chip never shows either. The corners follow the same
      // pattern on `data-current`.
      //
      // Motion, from Figma's prototype (figma/chip-motion.json): default to hover is Smart Animate
      // over 150ms on Tailwind's ease-in-out; hover to pressed is a spring, the theme's
      // `ease-spring` over its 400ms, which springs the corners (and the fill with them).
      className={[
        cx(`
          preflight inline-flex items-center justify-center rounded-pill-xs px-4 py-1.5 font-sans text-sm
          font-medium whitespace-nowrap transition-colors-radius duration-150 ease-in-out outline-none
          data-current:rounded-lg
          data-current:not-data-disabled:data-pressed:rounded-md
          data-focus-visible:outline-2 data-focus-visible:outline-offset-2
          data-focus-visible:outline-fuchsia-600 data-focus-visible:outline-solid
          not-data-disabled:data-pressed:duration-400 not-data-disabled:data-pressed:ease-spring
          not-data-current:not-data-disabled:data-pressed:rounded-lg
          motion-reduce:transition-none
          data-[tone=current]:bg-fuchsia-700 data-[tone=current]:text-white
          data-[tone=current]:not-data-disabled:not-data-pressed:data-hovered:bg-fuchsia-800
          data-[tone=current]:not-data-disabled:data-pressed:bg-fuchsia-900
          data-[tone=default]:bg-fuchsia-100 data-[tone=default]:text-fuchsia-950
          data-[tone=default]:not-data-disabled:not-data-pressed:data-hovered:bg-fuchsia-200
          data-[tone=default]:not-data-disabled:data-pressed:bg-fuchsia-300
          data-[tone=muted]:bg-stone-100 data-[tone=muted]:text-stone-700
          data-[tone=muted]:not-data-disabled:not-data-pressed:data-hovered:bg-stone-200
          data-[tone=muted]:not-data-disabled:data-pressed:bg-stone-300
          data-[tone=muted-current]:bg-stone-700 data-[tone=muted-current]:text-white
          data-[tone=muted-current]:not-data-disabled:not-data-pressed:data-hovered:bg-stone-800
          data-[tone=muted-current]:not-data-disabled:data-pressed:bg-stone-900
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </Link>
  );
}
