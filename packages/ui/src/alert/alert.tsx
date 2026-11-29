import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Alert" component set (Workers Comp Design System, page "Alert", node 98:250).
 * Prop names and values are the Figma property names and values, so `tone=warning` in Figma is
 * `<Alert tone="warning">` here; Figma's Title text property is `title` and its Description is
 * `children`.
 *
 * An Alert is static, as in Figma: no icon, no dismiss button, no states, so there is no comp0
 * behaviour to wrap. It renders a plain `div` with no role, because a notice that is on the page
 * from the start shouldn't interrupt a screen reader. One that appears in answer to something the
 * person did can pass `aria-live="polite"`, or `role="alert"` when it is urgent.
 *
 * Figma draws the 1px stroke inside the padding (its stroke isn't included in the layout), so the
 * title starts 16px from the outer edge: in CSS that is the 1px border plus `p-3.75`.
 * Figma draws it 448px wide (container/md); in code it fills its container.
 */
export type AlertTone = "info" | "success" | "warning" | "error";

export type AlertProps = Omit<ComponentPropsWithoutRef<"div">, "title"> & {
  tone?: AlertTone;
  /**
   * Figma's Title text property, in text-sm/semibold. It takes the place of the native `title`
   * attribute, which an Alert doesn't pass on.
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
 * utilities or plain CSS override them.
 */
export function Alert({ tone = "info", title, className, children, ...props }: AlertProps) {
  return (
    <div
      {...props}
      data-tone={tone}
      className={[
        cx(`
          preflight flex w-full flex-col gap-1 rounded-lg border p-3.75 font-sans text-sm font-semibold
          data-[tone=error]:border-red-200 data-[tone=error]:bg-red-50 data-[tone=error]:text-red-900
          data-[tone=info]:border-blue-200 data-[tone=info]:bg-blue-50 data-[tone=info]:text-blue-900
          data-[tone=success]:border-green-200 data-[tone=success]:bg-green-50
          data-[tone=success]:text-green-900
          data-[tone=warning]:border-amber-200 data-[tone=warning]:bg-amber-50
          data-[tone=warning]:text-amber-900
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {shows(title) && (
        // The title takes the Alert's own type and colour, as Figma's label does.
        <p data-slot="title">{title}</p>
      )}
      {shows(children) && (
        <div
          data-slot="description"
          data-tone={tone}
          className={cx(`
            font-normal
            data-[tone=error]:text-red-800
            data-[tone=info]:text-blue-800
            data-[tone=success]:text-green-800
            data-[tone=warning]:text-amber-800
          `)}
        >
          {children}
        </div>
      )}
    </div>
  );
}
