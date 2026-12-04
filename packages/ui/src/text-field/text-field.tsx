import type { ComponentProps, ReactNode } from "react";
import { dataAttr } from "@comp0/core";
import { Description, FieldError, Input, Label, TextField as Comp0TextField } from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "TextField" component set (Workers Comp Design System, page "TextField",
 * node 98:232), in the Footnote style: a label, the input, a description and, when invalid, an
 * error message, in a column. The Figma text properties are the props of the same name (`label`,
 * `placeholder`, `value`, `description`, `errorMessage`), and `invalid=true` is `invalid`.
 *
 * Behaviour comes from comp0's TextField and Input: the label is the input's, the description and
 * the error message describe it, and the error message is shown only while the field is invalid.
 * Figma's `state` property is reported on the input as `data-hovered`, `data-focused`,
 * `data-focus-visible` and `data-disabled`, and `invalid` as `data-invalid`; `state=readonly` is the
 * input's own `readOnly`, which the classes select on with `read-only:`. A text input matches
 * `:focus-visible` however it is focused, so a click shows the dotted ring as well as a Tab does.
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
      className={[cx(`preflight flex w-80 flex-col gap-1.5`), className].filter(Boolean).join(" ")}
    >
      {/*
        The label row: the label and, while invalid, an error-coloured "×" after it, on one
        baseline. The "×" is drawn for sighted readers only; the error message says it in words.
      */}
      <Label
        className={cx(`
          flex items-baseline gap-1 font-serif text-base font-bold text-ink
          data-disabled:text-ink-3
        `)}
        data-disabled={dataAttr(Boolean(disabled))}
      >
        {label}
        {invalid && (
          <span aria-hidden="true" className={cx(`font-mono text-sm font-normal text-error`)}>
            ×
          </span>
        )}
      </Label>
      {/*
        The browser's input styles are reset by the TextField's `preflight`. The input is 40px tall
        with its text centred in it, as in Figma; a 1px rule on three sides, and along the bottom the
        2px underline, an inset shadow (`inset-shadow-underline`) whose colour follows the state.
        While the placeholder shows, the input is drawn in the placeholder's colour, as in Figma.

        Invalid draws the error stripes in place of the underline. Focus fills the input with
        brand-wash, turns the underline brand and draws the dotted ring outside it. Read-only is
        dashed ink-3 sides on wash, with the ink underline. Disabled is a dashed ink-3 edge on all
        four sides with no fill and no underline, and beats the others.
      */}
      <Input
        {...inputProps}
        className={cx(`
          h-10 border border-b-0 border-rule bg-paper px-3 font-serif text-lg font-normal text-ink
          inset-shadow-ink transition-colors outline-none
          not-data-disabled:not-data-invalid:inset-shadow-underline
          not-data-disabled:read-only:bg-wash
          not-data-disabled:data-invalid:underline-stripes
          placeholder:text-ink-3
          placeholder-shown:text-ink-3
          read-only:border-dashed read-only:border-ink-3
          data-disabled:border-b data-disabled:bg-transparent data-disabled:text-ink-3
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          not-read-only:data-focused:bg-brand-wash not-read-only:data-focused:inset-shadow-brand
          data-hovered:border-ink-3
        `)}
      />
      {shows(description) && (
        <Description className={cx(`font-serif text-base font-normal text-ink-2`)}>{description}</Description>
      )}
      {shows(errorMessage) && (
        <FieldError className={cx(`font-serif text-base font-normal text-error`)}>{errorMessage}</FieldError>
      )}
    </Comp0TextField>
  );
}
