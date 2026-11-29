import { dataAttr } from "@comp0/core";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Card" component and its parts (Workers Comp Design System, page "Card"):
 * Card 249:353, CardHeader 98:258, CardMeta 249:240, CardCode 249:226, CardTitle 98:252,
 * CardDate 249:228, CardDescription 98:254, CardContent 98:256, CardDetails 249:233,
 * CardDetail 249:230 and CardFooter 98:263. Each part is the component of the same name;
 * Figma's Label text properties are `children`, and CardDetail's `term` text property is `term`.
 *
 * A Card is layout, with no behaviour, so there is no comp0 part to wrap. The Card's `preflight`
 * resets the parts inside it. CardTitle, CardDate, CardDescription and CardCode clear their own
 * margin (`m-0`), so an `h3` or `p` has no browser margin in a CardHeader used on its own.
 *
 * The Card draws a 2px ink edge along its top and a 1px rule around its body. `selected` is
 * Figma's selected=true: it swaps both for a 2px brand edge. It is visual only, so mark the
 * selection for assistive technology (`aria-current` or `aria-selected`) on what the Card fits.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type CardProps = ComponentProps<"div"> & {
  /** Figma's selected Card: a brand edge in place of the rule. Visual only. */
  selected?: boolean;
};

/** A blog-post style card: a body under a top edge, with its parts stacked inside. */
export function Card({ className, selected = false, children, ...props }: CardProps) {
  return (
    <div
      {...props}
      data-slot="card"
      data-selected={dataAttr(selected)}
      className={[
        cx(`
          preflight flex w-full flex-col border-t-2 border-ink bg-paper font-serif
          data-selected:border-2 data-selected:border-brand
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        data-slot="card-body"
        className={cx(`
          flex flex-col items-start gap-3 border-x border-b border-rule px-5 pt-4 pb-3
          in-data-selected:border-0
        `)}
      >
        {children}
      </div>
    </div>
  );
}

export type CardHeaderProps = ComponentProps<"div">;

/** Holds a CardMeta, a CardTitle, a CardDate and a CardDescription, each hugging its content. */
export function CardHeader({ className, ...props }: CardHeaderProps) {
  return (
    <div
      {...props}
      data-slot="card-header"
      className={[cx(`flex flex-col items-start gap-1.5 self-stretch font-serif`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export type CardMetaProps = ComponentProps<"div">;

/** The row above a post's title: a Badge and a CardCode, wrapping on a narrow card. */
export function CardMeta({ className, ...props }: CardMetaProps) {
  return (
    <div
      {...props}
      data-slot="card-meta"
      className={[cx(`flex flex-wrap items-center gap-x-3 gap-y-1.5 font-serif`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export type CardCodeProps = ComponentProps<"span">;

/** A claim code, set in the mono face. */
export function CardCode({ className, ...props }: CardCodeProps) {
  return (
    <span
      {...props}
      data-slot="card-code"
      className={[cx(`m-0 font-mono text-xs font-normal text-ink-2`), className].filter(Boolean).join(" ")}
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
      className={[cx(`m-0 font-serif text-2xl font-bold text-heading-2`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export type CardDateProps = ComponentProps<"time"> & {
  /** The machine-readable date, e.g. `2026-10-14`. */
  dateTime: string;
};

/** The post's date: a `time` element, with the machine-readable `dateTime` it requires. */
export function CardDate({ className, ...props }: CardDateProps) {
  return (
    <time
      {...props}
      data-slot="card-date"
      className={[cx(`m-0 block font-serif text-lg font-bold text-ink`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardDescriptionProps = ComponentProps<"p">;

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <p
      {...props}
      data-slot="card-description"
      className={[cx(`m-0 font-serif text-lg font-normal text-ink`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardContentProps = ComponentProps<"div">;

export function CardContent({ className, ...props }: CardContentProps) {
  return (
    <div
      {...props}
      data-slot="card-content"
      className={[cx(`font-serif text-base font-normal text-ink`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardDetailsProps = ComponentProps<"dl">;

/** A stack of CardDetail rows: the `dl` that holds them. */
export function CardDetails({ className, ...props }: CardDetailsProps) {
  return (
    <dl
      {...props}
      data-slot="card-details"
      className={[cx(`m-0 flex flex-col items-start gap-0.5`), className].filter(Boolean).join(" ")}
    />
  );
}

export type CardDetailProps = ComponentProps<"div"> & {
  /** The label on the left of the row, in the mono face (Figma's `term`). */
  term: ReactNode;
};

/** One row of a CardDetails: a term, then its value (the children). */
export function CardDetail({ term, className, children, ...props }: CardDetailProps) {
  return (
    <div
      {...props}
      data-slot="card-detail"
      className={[cx(`flex items-baseline gap-4`), className].filter(Boolean).join(" ")}
    >
      <dt
        data-slot="card-detail-term"
        className={cx(`w-16 shrink-0 font-mono text-xs font-normal text-ink-2`)}
      >
        {term}
      </dt>
      <dd data-slot="card-detail-value" className={cx(`m-0 font-serif text-base font-normal text-ink`)}>
        {children}
      </dd>
    </div>
  );
}

export type CardFooterProps = ComponentProps<"div">;

/** Room for Buttons, at the end of the row. */
export function CardFooter({ className, ...props }: CardFooterProps) {
  return (
    <div
      {...props}
      data-slot="card-footer"
      className={[cx(`flex items-center justify-end gap-2 self-stretch font-serif`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
