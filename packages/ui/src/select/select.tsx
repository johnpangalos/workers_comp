import type { ComponentProps, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { dataAttr, mergeProps, useFocusRing } from "@comp0/core";
import {
  Description,
  FieldError,
  Label,
  Select as Comp0Select,
  SelectOption as Comp0SelectOption,
  type SelectOptionProps as Comp0SelectOptionProps,
  SelectPopover,
  type SelectProps as Comp0SelectProps,
  SelectTrigger,
  SelectValue,
} from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Select" components (Workers Comp Design System, page "Select"): the field
 * `Select` (node 100:79) is a label, a `SelectTrigger` (100:43) and a description, or an error
 * message when `invalid`; the trigger opens a `Listbox` (100:53) of `SelectOption`s (100:52).
 * Prop names are the Figma property names: `label`, `description`, `errorMessage` and `invalid` on
 * the field, the trigger's `value` text is the selected option's label (or `placeholder`), and an
 * option's `Label` is its children.
 *
 * Behaviour comes from comp0's headless Select: the trigger is a button that opens the listbox on
 * click, Enter, Space or the arrow keys, types ahead while closed, and is labelled by the label and
 * described by the description or error message; in the listbox the arrow keys, Home and End move
 * between options, Enter or Space picks one, Escape closes it, and Tab closes it and moves on. A
 * hidden native `<select>` takes part in forms (`name`, `required`). Figma's trigger `state` is
 * comp0's data attributes: `data-hovered`, `data-focus-visible`, `data-disabled` and `data-open`.
 * An option's `state=highlighted` is the option that has focus: the arrow keys move focus, and so
 * does the pointer, so one option is highlighted at a time; `state=selected-highlighted` is the
 * selected option while it has focus.
 *
 * The look: a 56px pill-shaped trigger (`radius/pill-md`) with a stone-500 border, fuchsia on hover;
 * focused by keyboard or open, its border is 2px and its corners squarer (`radius/2xl`), and that
 * border is the focus indicator (there is no separate ring). The listbox is white, `radius/4xl` and
 * `shadow-lg`, with no border; its options are pills, fuchsia-100 when highlighted and filled
 * fuchsia-700 (fuchsia-800 while highlighted) when selected.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

/** One option of `items`: its value, the label shown for it, and whether it can be chosen. */
export type SelectItem = { value: string; label: string; disabled?: boolean };

export type SelectProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  /** The selected option's value. Controlled: give it with `onValueChange`. */
  value?: string;
  /** The option selected at first, for an uncontrolled Select. None by default: the placeholder shows. */
  defaultValue?: string;
  /** Whether the listbox is open. Controlled: give it with `onOpenChange`. */
  open?: boolean;
  /** Whether the listbox is open at first. */
  defaultOpen?: boolean;
  /** Called with the listbox's next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Figma's `state=disabled`: the trigger can't be focused or opened. */
  disabled?: boolean;
  /** Figma's `invalid=true`: a red border, and `errorMessage` in place of `description`. */
  invalid?: boolean;
  /** Required in a form: the hidden native select is `required`. */
  required?: boolean;
  /** The form field's name: the selected value is submitted under it. */
  name?: string;
  /** The id of the form the hidden native select belongs to, when it isn't inside it. */
  form?: string;
  /** The field's label, Figma's `label`. Give it, or an `aria-label`, so the Select has a name. */
  label?: ReactNode;
  /** Help under the trigger, Figma's `description`. Hidden while `invalid` shows `errorMessage`. */
  description?: ReactNode;
  /** Shown under the trigger, in red, while `invalid` (Figma's `invalid=true`). */
  errorMessage?: ReactNode;
  /** Shown in the trigger, in stone-600, while nothing is selected. */
  placeholder?: ReactNode;
  /** The options, as data. Or give `SelectOption`s as children. */
  items?: Iterable<SelectItem>;
  /** `SelectOption`s, used when `items` isn't given. */
  children?: ReactNode;
  /** Called with the value of the option the user picks. */
  onValueChange?: (value: string) => void;
};

/**
 * `className` is appended to the Select's classes as is, so a consumer's utilities (a width, say)
 * override them. The listbox opens below the trigger, `spacing/1` (4px) away. An `aria-label` or
 * `aria-labelledby` names the trigger and the listbox, which comp0 otherwise names by the label.
 */
export function Select({
  label,
  description,
  errorMessage,
  placeholder,
  items,
  children,
  onValueChange,
  invalid,
  disabled,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: SelectProps) {
  // A disabled trigger can't take focus, but a key event sent to it still reached comp0's
  // ArrowDown-opens and type-ahead handling; marking it handled keeps a disabled Select shut.
  const preventWhenDisabled = (event: KeyboardEvent) => {
    if (disabled) event.preventDefault();
  };
  // comp0 leaves the listbox open when Tab takes the focus out of it; a native select's closes.
  // Hiding the popover closes it the way a click outside does, and the focus moves on. (jsdom has
  // no popover API, hence the optional call.)
  const closeOnTab = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Tab") event.currentTarget.hidePopover?.();
  };
  let options = children;
  if (items) {
    options = Array.from(items, (item) => (
      <SelectOption key={item.value} value={item.value} disabled={item.disabled}>
        {item.label}
      </SelectOption>
    ));
  }
  return (
    <Comp0Select
      {...(props as Comp0SelectProps)}
      as="div"
      disabled={disabled}
      invalid={invalid}
      onChange={onValueChange}
      // A column of the label, the trigger and the description or error message, 320px wide
      // (`spacing/80`) and `spacing/2` apart like the Figma field. The label's type
      // (text-sm/semibold, stone-900) is set here: the label inherits it, and the description and
      // error message set their own.
      className={[
        cx(`preflight flex w-80 flex-col items-stretch gap-2 font-sans text-sm font-semibold text-stone-900`),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label !== undefined && <Label>{label}</Label>}
      <SelectTrigger
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        data-invalid={dataAttr(Boolean(invalid))}
        onKeyDown={preventWhenDisabled}
        // The browser's button styles are reset by the Select's `preflight`. A row of the value and
        // the chevron, `spacing/2` apart, with `spacing/4` of padding: Figma's stroke is inside the
        // box and not part of its layout, so the padding here is Figma's less the border (`p-3.75`
        // with the 1px border, `p-3.5` with the 2px one), and the box is Figma's 56px.
        //
        // States: disabled wins over everything. Otherwise the trigger is open (`data-open`),
        // focused by keyboard and not open (`data-focus-visible`), hovered and neither, or at rest;
        // those four never match together, and each colour rule is for one of them, valid or
        // invalid, so no two colour rules match at once and none depends on the stylesheet's order.
        // Open and focus-visible share the engaged look: a 2px border, `radius/2xl`, white. The
        // placeholder is stone-600, from the Select's `data-placeholder`.
        //
        // Motion, from Figma's prototype (figma/select-motion.json): rest to hover is Smart Animate
        // over 150ms on Tailwind's ease-in-out; hover to open (a click) and rest to focus (the Tab key)
        // are a spring, the theme's `ease-spring` over its 400ms, which springs the corners from the
        // pill to `radius/2xl`.
        className={cx(`
          flex w-full items-center gap-2 rounded-pill-md border border-stone-500 bg-white p-3.75 font-sans
          text-base font-normal text-stone-900 transition-colors-radius duration-150 ease-in-out outline-none
          not-data-disabled:in-data-placeholder:text-stone-600
          not-data-disabled:not-data-open:data-focus-visible:rounded-2xl
          not-data-disabled:not-data-open:data-focus-visible:border-2
          not-data-disabled:not-data-open:data-focus-visible:p-3.5
          not-data-disabled:not-data-open:data-focus-visible:duration-400
          not-data-disabled:not-data-open:data-focus-visible:ease-spring
          not-data-disabled:data-open:rounded-2xl not-data-disabled:data-open:border-2
          not-data-disabled:data-open:p-3.5 not-data-disabled:data-open:duration-400
          not-data-disabled:data-open:ease-spring
          data-disabled:pointer-events-none data-disabled:border-stone-200 data-disabled:bg-stone-100
          data-disabled:text-stone-400
          not-data-invalid:not-data-disabled:not-data-open:data-focus-visible:border-fuchsia-700
          not-data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:border-fuchsia-700
          not-data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:bg-fuchsia-50
          not-data-invalid:not-data-disabled:data-open:border-fuchsia-700
          data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:not-data-hovered:border-red-600
          data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:border-red-700
          data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:bg-red-50
          data-invalid:not-data-disabled:not-data-open:data-focus-visible:border-red-600
          data-invalid:not-data-disabled:data-open:border-red-600
          motion-reduce:transition-none
        `)}
      >
        {/* The value or placeholder fills the trigger and truncates, as in Figma. */}
        <SelectValue placeholder={placeholder} className={cx(`min-w-0 flex-1 truncate text-left`)} />
        {/* Figma's "Chevron": a 16px frame (`spacing/4`) after the value, stone-600, stone-400 disabled. */}
        <svg
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
          className={cx(`
            size-4 shrink-0 text-stone-600
            in-data-disabled:text-stone-400
          `)}
        >
          <path d="M3 6.06 4.06 5 8 8.94 11.94 5 13 6.06 8 11Z" />
        </svg>
      </SelectTrigger>
      {/* The description, stone-600, and the error message, red-600: both text-sm/normal. */}
      {description !== undefined && !invalid && (
        <Description className={cx(`text-sm font-normal text-stone-600`)}>{description}</Description>
      )}
      {errorMessage !== undefined && (
        <FieldError className={cx(`text-sm font-normal text-red-600`)}>{errorMessage}</FieldError>
      )}
      <SelectPopover
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        placement="bottom start"
        offset={4}
        onKeyDown={closeOnTab}
        // Figma's "Listbox": white, `radius/4xl` and `shadow-lg`, with no border, as wide as the
        // Select. The UA popover styles (padding, border, colours) are reset by the Select's
        // `preflight`: the popover stays inside the Select's element.
        className={cx(`w-80 rounded-4xl bg-white font-sans text-stone-900 shadow-lg`)}
      >
        {/* The column the options sit in, Figma's "Options": `spacing/3` of padding, `spacing/1` apart. */}
        <div className={cx(`flex flex-col gap-1 p-3`)}>{options}</div>
      </SelectPopover>
    </Comp0Select>
  );
}

export type SelectOptionProps = Comp0SelectOptionProps;

/**
 * One option: `value` is what the Select reports, children are its label. Pointing at an option
 * focuses it, as the arrow keys do, so the highlighted option is always the focused one. A disabled
 * option can't be focused or picked. A consumer's handlers run after the focus and pointer ones.
 */
export function SelectOption({ className, disabled, children, ...props }: SelectOptionProps) {
  const { focusProps, isFocused } = useFocusRing({ disabled });
  const pointerProps = {
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (disabled || event.pointerType === "touch") return;
      if (event.currentTarget !== event.currentTarget.ownerDocument.activeElement)
        event.currentTarget.focus();
    },
  };
  return (
    <Comp0SelectOption
      {...(mergeProps(focusProps, pointerProps, props) as SelectOptionProps)}
      disabled={disabled}
      data-highlighted={dataAttr(isFocused && !disabled)}
      // A pill (`radius/pill-sm`), 40px tall. Highlighted is the option with focus, fuchsia-100;
      // selected is filled fuchsia-700 with white semibold text and `radius/xl` corners, and
      // fuchsia-800 while it is also highlighted (Figma's `state=selected-highlighted`); disabled
      // is stone-400 and never highlighted or shown selected. Each colour rule is for one of these,
      // so none match together. Default to highlighted fades over 150ms on Tailwind's ease-in-out
      // (figma/select-option-motion.json).
      className={[
        cx(`
          flex cursor-default items-center rounded-pill-sm px-4 py-2 font-sans text-base font-normal
          text-stone-900 transition-colors duration-150 ease-in-out outline-none
          data-disabled:text-stone-400
          not-data-selected:data-highlighted:bg-fuchsia-100
          not-data-selected:data-highlighted:text-fuchsia-950
          not-data-disabled:data-selected:rounded-xl not-data-disabled:data-selected:font-semibold
          not-data-disabled:data-selected:text-white
          not-data-disabled:data-selected:not-data-highlighted:bg-fuchsia-700
          not-data-disabled:data-selected:data-highlighted:bg-fuchsia-800
          motion-reduce:transition-none
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* The label, Figma's text layer, hugging its text. */}
      <span>{children}</span>
    </Comp0SelectOption>
  );
}
