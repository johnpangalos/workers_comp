import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Alert" component set (Workers Comp Design System, page "Alert", node 98:250,
 * "Footnote" style). Prop names and values are the Figma property names and values, so
 * `variant=banner, tone=warning` in Figma is `<Alert variant="banner" tone="warning">` here.
 * Figma's Title text property is `title` and its Description is `children`.
 *
 * Two variants, drawn from the same tones:
 * - `inline` (default): a 2px ink frame on paper, with a 14px band down its left edge. The band
 *   is a 120° stripe of the tone's colour (solid for success), and the title and description sit
 *   to its right.
 * - `banner`: a full-width line on the tone's solid colour, with a black-framed white box centred
 *   in it. The title is set in capitals above the description.
 *
 * An Alert is static, as in Figma: no icon, no dismiss button, no states, so there is no comp0
 * behaviour to wrap. It renders a plain `div` with no role, because a notice that is on the page
 * from the start shouldn't interrupt a screen reader. One that appears in answer to something the
 * person did can pass `aria-live="polite"`, or `role="alert"` when it is urgent.
 *
 * Figma draws the 2px frame and the 8px banner frame inside the layout, so the CSS borders are
 * the same width and the content sits where Figma puts it. The stripes are not in Figma's export
 * (Figma draws them as a tiled image fill): they are the theme's `stripes-*` and `stripe-*`
 * utilities, checked against the theme in the playground's Figma spec.
 * Figma draws it 448px wide (container/md); in code it fills its container.
 */
export type AlertTone = "info" | "success" | "warning" | "error";
export type AlertVariant = "inline" | "banner";

export type AlertProps = Omit<ComponentPropsWithoutRef<"div">, "title"> & {
  variant?: AlertVariant;
  tone?: AlertTone;
  /**
   * Figma's Title text property. It takes the place of the native `title` attribute, which an
   * Alert doesn't pass on.
   */
  title?: ReactNode;
};

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

// Whether a title or description has something to show: `{show && "…"}` and `""` render no
// element, so there is no empty line and no gap above it. 0 is content.
const shows = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== "";

/**
 * `className` is appended as is, after the Alert's own classes, so a consumer's Tailwind
 * utilities or plain CSS override them. The component's own `data-*` attributes come after the
 * consumer's props, so they win. An unknown `variant` renders the inline one.
 */
export function Alert({
  variant = "inline",
  tone = "info",
  title,
  className,
  children,
  ...props
}: AlertProps) {
  const banner = variant === "banner";
  return (
    <div
      {...props}
      data-variant={(banner && "banner") || "inline"}
      data-tone={tone}
      className={[
        cx(`preflight flex w-full font-serif`),
        !banner &&
          cx(`
            flex-row border-2 border-ink bg-paper
            data-[tone=error]:border-error
          `),
        banner &&
          cx(`
            flex-row justify-center px-4 py-9
            data-[tone=error]:bg-red-600 data-[tone=error]:stripes-gray-700 data-[tone=error]:stripe-7.5
            data-[tone=info]:bg-yellow-400 data-[tone=info]:stripes-gray-700 data-[tone=info]:stripe-7.5
            data-[tone=success]:bg-green-700
            data-[tone=warning]:bg-orange-500 data-[tone=warning]:stripes-gray-700
            data-[tone=warning]:stripe-7.5
          `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {!banner && (
        <span
          aria-hidden="true"
          data-slot="band"
          data-tone={tone}
          className={cx(`
            w-3.5 shrink-0 self-stretch border-r-2 border-ink
            data-[tone=error]:border-error data-[tone=error]:bg-error data-[tone=error]:stripes-hazard-ink
            data-[tone=error]:stripe-1.5
            data-[tone=info]:bg-hazard data-[tone=info]:stripes-hazard-ink data-[tone=info]:stripe-1.5
            data-[tone=success]:bg-success
            data-[tone=warning]:bg-hazard-warn data-[tone=warning]:stripes-hazard-ink
            data-[tone=warning]:stripe-1.5
          `)}
        />
      )}
      {!banner && (
        <div
          data-slot="body"
          data-tone={tone}
          className={cx(`
            flex min-w-0 flex-1 flex-col gap-0.5 px-4 pt-3 pb-3.5 text-lg font-bold text-ink
            data-[tone=error]:text-error
          `)}
        >
          {shows(title) && (
            // The title takes the body's type and colour, as Figma's label does; the description
            // overrides them.
            <p data-slot="title">{title}</p>
          )}
          {shows(children) && (
            <div data-slot="description" data-tone={tone} className={cx(`text-base font-normal text-ink-2`)}>
              {children}
            </div>
          )}
        </div>
      )}
      {banner && (
        <div
          data-slot="box"
          className={cx(
            `flex w-full max-w-md flex-col items-center gap-0.5 border-8 border-black bg-white px-5 py-2.5`,
          )}
        >
          {shows(title) && (
            <p data-slot="title" className={cx(`text-3xl font-medium text-black uppercase`)}>
              {title}
            </p>
          )}
          {shows(children) && (
            <div
              data-slot="description"
              className={cx(`w-full text-center text-base font-normal text-stone-700`)}
            >
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
