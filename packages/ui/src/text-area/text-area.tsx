import type { ComponentProps, ReactNode } from "react";
import {
  Description as Comp0Description,
  FieldError as Comp0FieldError,
  Label as Comp0Label,
  TextArea as Comp0TextArea,
  TextField as Comp0TextField,
} from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "TextArea" component set (Workers Comp Design System, page "TextArea", node
 * 98:133): a label, a textarea, a description and, when invalid, an error message, in a column.
 * Prop names are the Figma property names: the text properties `label`, `placeholder`,
 * `description` and `errorMessage`, and the variant `invalid`. Figma's `state` (hover, focus,
 * disabled) is not a prop: comp0's TextArea reports it as `data-hovered`, `data-focus-visible` and
 * `data-disabled`, and `invalid` as `data-invalid`, which the textarea's classes select on.
 *
 * Behaviour comes from comp0: its TextField wires the label to the textarea and the description and
 * error message to `aria-describedby`, and only mounts the error message while the field is invalid.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type TextAreaProps = Omit<ComponentProps<"textarea">, "className" | "children"> & {
  /** The label above the textarea; Figma's `label`. */
  label: ReactNode;
  /** Help under the textarea, read with it by screen readers; Figma's `description`. */
  description?: ReactNode;
  /** Shown under the description while `invalid`, and announced; Figma's `errorMessage`. */
  errorMessage?: ReactNode;
  /** Draws the field as invalid and sets `aria-invalid`; Figma's `invalid`. */
  invalid?: boolean;
  /** Appended to the field's classes (the column that holds the label and the textarea). */
  className?: string;
};

/**
 * Every other prop (`placeholder`, `name`, `rows`, `value`, `defaultValue`, `onChange`, `ref`, …)
 * goes to the native textarea. `className` is appended to the field's classes as is, so a consumer's
 * utilities override them.
 */
export function TextArea({
  label,
  description,
  errorMessage,
  invalid,
  disabled,
  required,
  id,
  className,
  ...props
}: TextAreaProps) {
  return (
    <Comp0TextField
      as="div"
      id={id}
      invalid={invalid}
      disabled={disabled}
      required={required}
      // The column, in the label's type. The description and error message set their own weight
      // and colour.
      className={[
        cx(`preflight flex flex-col items-start gap-2 font-sans text-sm font-semibold text-stone-900`),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Comp0Label>{label}</Comp0Label>
      {/*
        The browser's textarea styles are reset by the TextArea's `preflight`. It is at least
        Figma's minimum height, `spacing/32` (`min-h-32`, 128px, four lines of text);
        `rows={5}` or more makes it taller. Figma draws no resize handle, so it has none
        (`resize-none`): longer text scrolls.

        Figma draws the border inside the box and outside its layout (the padding, spacing/4, is
        measured from the edge), so the padding here is Figma's less the border: `p-3.75` beside
        the 1px border, `p-3.5` beside the 2px one while focused, and the text stays put.

        Figma draws the placeholder as the control's text, so while the placeholder shows, the
        textarea's own colour is the placeholder's (`placeholder-shown`); typed text is stone-900.
        The states are sets of selectors that can't match together: focus beats hover, disabled
        beats invalid, and invalid swaps fuchsia for red.

        Motion, from Figma's prototype (figma/text-area-motion.json): default to hover is Smart
        Animate over 150ms on Tailwind's ease-in-out; hover to focus (a click) is a spring, the
        theme's `ease-spring` over its 400ms, which tightens the corners from `rounded-3xl` to
        `rounded-xl`.
      */}
      <Comp0TextArea
        {...props}
        className={cx(`
          block min-h-32 w-full resize-none rounded-3xl border border-stone-500 bg-white p-3.75 font-sans
          text-base font-normal text-stone-900 transition-colors-radius duration-150 ease-in-out outline-none
          placeholder:text-stone-600
          not-data-disabled:placeholder-shown:text-stone-600
          not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:border-fuchsia-700
          not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:bg-fuchsia-50
          not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:border-red-700
          not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:bg-red-50
          not-data-disabled:data-invalid:border-red-600
          data-disabled:pointer-events-none data-disabled:border-stone-200 data-disabled:bg-stone-100
          data-disabled:text-stone-400
          data-disabled:placeholder:text-stone-400
          data-focus-visible:rounded-xl data-focus-visible:border-2 data-focus-visible:p-3.5
          data-focus-visible:duration-400 data-focus-visible:ease-spring
          data-focus-visible:not-data-invalid:border-fuchsia-700
          motion-reduce:transition-none
        `)}
      />
      {description && (
        <Comp0Description className={cx(`font-normal text-stone-600`)}>{description}</Comp0Description>
      )}
      {errorMessage && (
        <Comp0FieldError className={cx(`font-normal text-red-600`)}>{errorMessage}</Comp0FieldError>
      )}
    </Comp0TextField>
  );
}
