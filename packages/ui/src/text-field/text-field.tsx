import type { ComponentProps, ReactNode } from "react";
import { Description, FieldError, Input, Label, TextField as Comp0TextField } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "TextField" component set (Workers Comp Design System, page "TextField",
 * node 98:232): a label, the input, a description and, when invalid, an error message, in a column.
 * The Figma text properties are the props of the same name (`label`, `placeholder`, `value`,
 * `description`, `errorMessage`), and `invalid=true` is `invalid`.
 *
 * Behaviour comes from comp0's TextField and Input: the label is the input's, the description and
 * the error message describe it, and the error message is shown only while the field is invalid.
 * Figma's `state` property is reported on the input as `data-hovered`, `data-focus-visible` and
 * `data-disabled`, and `invalid` as `data-invalid`. The classes in `TextField` select on them.
 * `data-focus-visible` follows the browser's `:focus-visible`: keyboard focus shows the ring, and
 * so does a click, because a text input matches `:focus-visible` however it is focused.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type TextFieldProps = Omit<
  ComponentProps<"input">,
  "children" | "className" | "defaultValue" | "disabled" | "id" | "onChange" | "required" | "value"
> & {
  /** The label, Figma's `label`. */
  label: ReactNode;
  /** Help shown under the input, Figma's `description`. */
  description?: ReactNode;
  /** Shown under the description while `invalid`, Figma's `errorMessage`. */
  errorMessage?: ReactNode;
  /** The value. Controlled: give it with `onChange`, or the field stays on it. */
  value?: string;
  /** The value at first, for an uncontrolled field. */
  defaultValue?: string;
  /** Called with the input's value each time the user changes it. */
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** Draws the field as invalid and shows `errorMessage`; Figma's `invalid=true`. */
  invalid?: boolean;
  required?: boolean;
  /** The input's id; the label, description and error message ids are made from it. */
  id?: string;
  /** Appended to the TextField's own classes, on the outer column. */
  className?: string;
};

/**
 * Whether a message was given something to show. Not `message && …`, which renders a bare `0` next to
 * the input when the message is the number 0.
 */
function shows(message: ReactNode) {
  return message === 0 || Boolean(message);
}

/**
 * The props not named above (`name`, `type`, `placeholder`, `autoComplete`, `ref`, event handlers)
 * go to the input. `className` is appended as is to the outer column, so a consumer's utilities or
 * plain CSS override its width.
 */
export function TextField({
  label,
  description,
  errorMessage,
  value,
  defaultValue,
  onChange,
  disabled,
  invalid,
  required,
  id,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <Comp0TextField
      as="div"
      id={id}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      disabled={disabled}
      invalid={invalid}
      required={required}
      className={[cx(`preflight flex w-80 flex-col gap-2 font-sans`), className].filter(Boolean).join(" ")}
    >
      <Label className={cx(`text-sm font-semibold text-stone-900`)}>{label}</Label>
      {/*
        The browser's input styles are reset by the TextField's `preflight`. While the
        placeholder shows, the input is drawn in the placeholder's colour, as in Figma.

        Figma draws the border inside the field and outside its layout (the padding, spacing/4,
        is measured from the edge), so the padding here is Figma's less the border: `p-3.75`
        beside the 1px border, `p-3.5` beside the 2px one while focused. The field stays 56px
        tall and the text stays put.

        The states, each a set of selectors that can't match together: focus beats hover,
        disabled beats invalid, and invalid swaps fuchsia for red.

        Motion, from Figma's prototype (figma/text-field-motion.json): default to hover is Smart
        Animate over 150ms on Tailwind's ease-in-out; hover to focus (a click) is a spring, the
        theme's `ease-spring` over its 400ms, which springs the corners from the pill radius (half
        the field's height) to the focused one.
      */}
      <Input
        {...inputProps}
        className={cx(`
          rounded-pill-md border border-stone-500 bg-white p-3.75 font-sans text-base font-normal
          text-stone-900 transition-colors-radius duration-150 ease-in-out outline-none
          placeholder:text-stone-600
          not-data-disabled:placeholder-shown:text-stone-600
          not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:border-fuchsia-700
          not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:bg-fuchsia-50
          not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:border-red-700
          not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:bg-red-50
          not-data-disabled:data-invalid:border-red-600
          data-disabled:border-stone-200 data-disabled:bg-stone-100 data-disabled:text-stone-400
          data-disabled:placeholder:text-stone-400
          data-focus-visible:rounded-2xl data-focus-visible:border-2 data-focus-visible:p-3.5
          data-focus-visible:duration-400 data-focus-visible:ease-spring
          data-focus-visible:not-data-invalid:border-fuchsia-700
          motion-reduce:transition-none
        `)}
      />
      {shows(description) && (
        <Description className={cx(`text-sm font-normal text-stone-600`)}>{description}</Description>
      )}
      {shows(errorMessage) && (
        <FieldError className={cx(`text-sm font-normal text-red-600`)}>{errorMessage}</FieldError>
      )}
    </Comp0TextField>
  );
}
