import type { ComponentProps, ReactNode } from "react";
import { dataAttr } from "@comp0/core";
import {
  CharacterCount as Comp0CharacterCount,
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
 * 98:133), in the Footnote style: a label, a textarea, a foot with the description and the count
 * and, when invalid, an error message, in a column. Prop names are the Figma property names: the
 * text properties `label`, `placeholder`, `description` and `errorMessage`, and the variant
 * `invalid`. Figma's `state` (hover, focus, disabled) is not a prop: comp0's TextArea reports it
 * as `data-hovered`, `data-focused`, `data-focus-visible` and `data-disabled`, and `invalid` as
 * `data-invalid`, which the textarea's classes select on; `state=readonly` is the textarea's own
 * `readOnly`, selected with `read-only:`.
 *
 * Behaviour comes from comp0: its TextField wires the label to the textarea and the description and
 * error message to `aria-describedby`, and only mounts the error message while the field is invalid.
 * Its CharacterCount draws Figma's count ("0 / 500") when `maxLength` is given.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type TextAreaProps = Omit<
  ComponentProps<"textarea">,
  "className" | "children" | "value" | "defaultValue"
> & {
  /** The label above the textarea; Figma's `label`. */
  label: ReactNode;
  /** Help under the textarea, read with it by screen readers; Figma's `description`. */
  description?: ReactNode;
  /** Shown under the description while `invalid`, and announced; Figma's `errorMessage`. */
  errorMessage?: ReactNode;
  /** Draws the field as invalid and sets `aria-invalid`; Figma's `invalid`. */
  invalid?: boolean;
  /** The text. Controlled: give it with `onChange`, or the textarea stays on it. */
  value?: string;
  /** The text at first, for an uncontrolled textarea. */
  defaultValue?: string;
  /**
   * The most characters the textarea takes. Given, the foot shows Figma's count, "12 / 500", next
   * to the description.
   */
  maxLength?: number;
  /** Appended to the field's classes (the column that holds the label and the textarea). */
  className?: string;
};

/**
 * Whether a message was given something to show. Not `message && …`, which renders a bare `0` in
 * the field when the message is the number 0.
 */
function shows(message: ReactNode) {
  return message === 0 || Boolean(message);
}

/**
 * Every other prop (`placeholder`, `name`, `rows`, `readOnly`, `onChange`, `ref`, …) goes to the
 * native textarea. `className` is appended to the field's classes as is, so a consumer's utilities
 * override them.
 */
export function TextArea({
  label,
  description,
  errorMessage,
  invalid,
  disabled,
  required,
  id,
  value,
  defaultValue,
  maxLength,
  className,
  ...props
}: TextAreaProps) {
  const counted = maxLength !== undefined;
  return (
    <Comp0TextField
      as="div"
      id={id}
      // The field holds the text, so the count can read it; the textarea still calls `onChange`.
      value={value}
      defaultValue={defaultValue ?? ""}
      invalid={invalid}
      disabled={disabled}
      required={required}
      className={[cx(`preflight flex w-80 flex-col gap-1.5`), className].filter(Boolean).join(" ")}
    >
      {/*
        The label row: the label and, while invalid, an error-coloured "×" after it, on one
        baseline. The "×" is drawn for sighted readers only; the error message says it in words.
      */}
      <Comp0Label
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
      </Comp0Label>
      {/*
        The browser's textarea styles are reset by the TextArea's `preflight`. It is at least
        Figma's minimum height, `spacing/28` (`min-h-28`, 112px, three lines of text); `rows={5}` or
        more makes it taller. Figma draws no resize handle, so it has none (`resize-none`): longer
        text scrolls. A 1px rule on three sides, and along the bottom the 2px underline, an inset
        shadow (`inset-shadow-underline`) whose colour follows the state.

        Figma draws the placeholder as the control's text, so while the placeholder shows, the
        textarea's own colour is the placeholder's (`placeholder-shown`); typed text is ink.
        The states are TextField's: invalid draws the error stripes in place of the underline,
        focus fills brand-wash with a brand underline and the dotted ring, read-only is dashed
        ink-3 sides on wash, and disabled, a dashed ink-3 edge all round, beats them all.
      */}
      <Comp0TextArea
        {...props}
        maxLength={maxLength}
        className={cx(`
          block min-h-28 w-full resize-none border border-b-0 border-rule bg-paper px-3 py-2.5 font-serif
          text-lg font-normal text-ink inset-shadow-ink transition-colors outline-none
          not-data-disabled:not-data-invalid:inset-shadow-underline
          not-data-disabled:read-only:bg-wash
          not-data-disabled:data-invalid:underline-stripes
          placeholder:text-ink-3
          placeholder-shown:text-ink-3
          read-only:border-dashed read-only:border-ink-3
          data-disabled:pointer-events-none data-disabled:border-b data-disabled:bg-transparent
          data-disabled:text-ink-3
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          not-read-only:data-focused:bg-brand-wash not-read-only:data-focused:inset-shadow-brand
          data-hovered:border-ink-3
        `)}
      />
      {/*
        The foot: the description, taking the room, and the count after it, on one baseline. It is
        drawn in the description's type, which Figma measures it by; the count sets its own.
      */}
      {(shows(description) || counted) && (
        <div className={cx(`flex items-baseline gap-3 font-serif text-base font-normal text-ink-2`)}>
          {shows(description) && <Comp0Description className={cx(`flex-1`)}>{description}</Comp0Description>}
          {counted && (
            <Comp0CharacterCount
              maxLength={maxLength}
              className={cx(`font-mono text-xs font-normal text-ink-2 tabular-nums`)}
            >
              {({ count, maxLength: limit }) => `${count} / ${limit}`}
            </Comp0CharacterCount>
          )}
        </div>
      )}
      {shows(errorMessage) && (
        <Comp0FieldError className={cx(`font-serif text-base font-normal text-error`)}>
          {errorMessage}
        </Comp0FieldError>
      )}
    </Comp0TextField>
  );
}
