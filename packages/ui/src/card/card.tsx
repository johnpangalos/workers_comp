import type { ComponentProps, ElementType } from "react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Card" component and its parts (Workers Comp Design System, page "Card"):
 * Card 98:321, CardHeader 98:258, CardTitle 98:252, CardDescription 98:254, CardContent 98:256
 * and CardFooter 98:263. Each part is the component of the same name; Figma's Label text
 * properties are `children`.
 *
 * A Card is layout, with no behaviour, so there is no comp0 part to wrap. The Card's `preflight`
 * resets the parts inside it. CardTitle and CardDescription also clear their own margin
 * (`m-0`), so an `h3` or `p` has no browser margin in a CardHeader used on its own.
 *
 * Figma draws the Card's 1px stroke inside its padding (the stroke isn't in the layout), so its
 * content starts 24px from the outer edge: in CSS that is the 1px border plus `p-5.75`. Figma
 * draws the Card 384px wide (spacing/96); in code it fills its container.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type CardProps = ComponentProps<"div">;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      {...props}
      data-slot="card"
      className={[
        cx(`
          preflight flex w-full flex-col gap-4 rounded-lg border border-gray-200 bg-white p-5.75 font-sans
          shadow-sm
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export type CardHeaderProps = ComponentProps<"div">;

/** Holds a CardTitle and a CardDescription, each hugging its text. */
export function CardHeader({ className, ...props }: CardHeaderProps) {
  return (
    <div
      {...props}
      data-slot="card-header"
      className={[cx(`flex flex-col items-start gap-1.5 font-sans`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardTitleProps<TElement extends ElementType = "h3"> = Omit<ComponentProps<TElement>, "as"> & {
  /** The element it renders, `h3` by default: another heading level, or any element or component. */
  as?: TElement;
};

export function CardTitle<TElement extends ElementType = "h3">({
  as,
  className,
  ...props
}: CardTitleProps<TElement>) {
  const Root: ElementType = as ?? "h3";
  return (
    <Root
      {...props}
      data-slot="card-title"
      className={[cx(`m-0 font-sans text-lg font-semibold text-gray-900`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export type CardDescriptionProps = ComponentProps<"p">;

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <p
      {...props}
      data-slot="card-description"
      className={[cx(`m-0 font-sans text-sm font-normal text-gray-600`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardContentProps = ComponentProps<"div">;

export function CardContent({ className, ...props }: CardContentProps) {
  return (
    <div
      {...props}
      data-slot="card-content"
      className={[cx(`font-sans text-sm font-normal text-gray-700`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardFooterProps = ComponentProps<"div">;

/** Room for Buttons, at the end of the row. */
export function CardFooter({ className, ...props }: CardFooterProps) {
  return (
    <div
      {...props}
      data-slot="card-footer"
      className={[cx(`flex items-center justify-end gap-2 font-sans`), className].filter(Boolean).join(" ")}
    />
  );
}
