import type { ComponentPropsWithoutRef, ElementType } from "react";
import { Link, type LinkProps } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Badge" component set (Workers Comp Design System, page "Badge", node 36:112),
 * in the Footnote style. Prop names and values are the Figma property names and values, so
 * `status=on-hold` in Figma is `<Badge status="on-hold">` here.
 *
 * With no `href` or `as`, a Badge is a plain span. With either, it is a link from comp0's
 * headless Link, which reports `data-focus-visible` for the styles to select on. `status` renders
 * as `data-status`. Only `on-hold` has a swatch: a child span marked `data-slot="swatch"` and
 * hidden from assistive technology, before the label.
 */
export type BadgeStatus = "open" | "pending" | "on-hold" | "denied" | "closed";

export type BadgeProps<TElement extends ElementType = "a"> = Omit<LinkProps<TElement>, "color"> & {
  /** The status the badge shows. Open, as in Figma's default. */
  status?: BadgeStatus;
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
  status = "open",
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
      data-status={status}
      className={[
        cx(`
          preflight inline-flex h-6 items-center gap-1.5 border px-2 font-mono text-xs font-medium
          whitespace-nowrap outline-none
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          data-[status=closed]:border-dashed data-[status=closed]:border-ink-3 data-[status=closed]:bg-paper
          data-[status=closed]:text-ink-3
          data-[status=denied]:border-error data-[status=denied]:bg-paper data-[status=denied]:text-error
          data-[status=on-hold]:border-ink data-[status=on-hold]:bg-paper data-[status=on-hold]:text-ink
          data-[status=open]:border-ink data-[status=open]:bg-ink data-[status=open]:text-paper
          data-[status=pending]:border-brand data-[status=pending]:bg-paper data-[status=pending]:text-brand
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {status === "on-hold" && (
        // The swatch: Figma's hazard fill with 120° ink stripes, 12px square with a 1px ink border.
        <span
          aria-hidden="true"
          data-slot="swatch"
          className={cx(`size-3 shrink-0 border border-ink bg-hazard stripes-hazard-ink stripe-0.75`)}
        />
      )}
      {children}
    </Root>
  );
}
