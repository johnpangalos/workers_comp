import type { ComponentPropsWithoutRef, ElementType } from "react";
import { Link, type LinkProps } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Badge" component set (Workers Comp Design System, page "Badge", node 36:112).
 * Prop names and values are the Figma property names and values, so `color=red` in Figma is
 * `<Badge color="red">` here.
 *
 * With no `href` or `as`, a Badge is a plain span. With either, it is a link from comp0's
 * headless Link, which reports `data-focus-visible` and `data-hovered` for the styles to select
 * on. The dot is a child span marked `data-slot="dot"` and hidden from assistive technology.
 *
 * Each colour is a solid pill, as in Figma: its 700 fill with a white label, and its 200 dot.
 * Keyboard focus on a link badge draws a 2px fuchsia-600 outline offset by 2px, as Button's does.
 */
export type BadgeColor =
  | "gray"
  | "stone"
  | "fuchsia"
  | "red"
  | "orange"
  | "amber"
  | "green"
  | "emerald"
  | "teal"
  | "blue"
  | "violet"
  | "pink";

export type BadgeProps<TElement extends ElementType = "a"> = Omit<LinkProps<TElement>, "color"> & {
  color?: BadgeColor;
  /** The coloured dot before the label. On by default, as in Figma. */
  dot?: boolean;
};

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

/**
 * `className` is appended as is, after the Badge's own classes, so a consumer's Tailwind
 * utilities or plain CSS override them.
 */
export function Badge<TElement extends ElementType = "a">({
  as,
  href,
  className,
  color = "gray",
  dot = true,
  children,
  ...props
}: BadgeProps<TElement>) {
  // A link through comp0's Link; with neither `href` nor `as`, a plain span.
  let Root: ElementType = Link;
  let rootProps: Record<string, unknown> = { ...props, as, href };
  if (as === undefined && href === undefined) {
    // `disabled` only means something on a link; a span would carry it as a stray attribute.
    const { disabled: _disabled, ...spanProps } = props as ComponentPropsWithoutRef<"span"> & {
      disabled?: boolean;
    };
    Root = "span";
    rootProps = spanProps;
  }

  return (
    <Root
      {...rootProps}
      data-color={color}
      className={[
        cx(`
          preflight inline-flex items-center gap-2 rounded-full px-3 py-1 font-sans text-sm font-semibold
          outline-none
          data-focus-visible:outline-2 data-focus-visible:outline-offset-2
          data-focus-visible:outline-fuchsia-600 data-focus-visible:outline-solid
          data-[color=amber]:bg-amber-700 data-[color=amber]:text-white
          data-[color=blue]:bg-blue-700 data-[color=blue]:text-white
          data-[color=emerald]:bg-emerald-700 data-[color=emerald]:text-white
          data-[color=fuchsia]:bg-fuchsia-700 data-[color=fuchsia]:text-white
          data-[color=gray]:bg-gray-700 data-[color=gray]:text-white
          data-[color=green]:bg-green-700 data-[color=green]:text-white
          data-[color=orange]:bg-orange-700 data-[color=orange]:text-white
          data-[color=pink]:bg-pink-700 data-[color=pink]:text-white
          data-[color=red]:bg-red-700 data-[color=red]:text-white
          data-[color=stone]:bg-stone-700 data-[color=stone]:text-white
          data-[color=teal]:bg-teal-700 data-[color=teal]:text-white
          data-[color=violet]:bg-violet-700 data-[color=violet]:text-white
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dot && (
        // The dot: a lighter shade of the badge it sits in.
        <span
          aria-hidden="true"
          data-slot="dot"
          data-color={color}
          className={cx(`
            size-2 shrink-0 rounded-full
            data-[color=amber]:bg-amber-200
            data-[color=blue]:bg-blue-200
            data-[color=emerald]:bg-emerald-200
            data-[color=fuchsia]:bg-fuchsia-200
            data-[color=gray]:bg-gray-200
            data-[color=green]:bg-green-200
            data-[color=orange]:bg-orange-200
            data-[color=pink]:bg-pink-200
            data-[color=red]:bg-red-200
            data-[color=stone]:bg-stone-200
            data-[color=teal]:bg-teal-200
            data-[color=violet]:bg-violet-200
          `)}
        />
      )}
      {children}
    </Root>
  );
}
