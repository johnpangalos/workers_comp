import { isValidElement } from "react";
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
 * does the pointer, so one option is highlighted at a time.
 *
 * The look is the Footnote style: Crimson Pro (`font-serif`) with Fira Code (`font-mono`) for the
 * caret and the check, square edges, and colours by role (`paper`, `ink`, `rule`, `brand`, `link`,
 * `error`) that follow the Light and Dark modes. The trigger is a 40px paper box with a 1px `rule`
 * border on three sides and an ink underline (`inset-shadow-underline`) where the fourth would be;
 * an invalid one swaps the underline for error stripes (`underline-stripes`), and a disabled one
 * is a dashed `ink-3` box. The listbox is a paper box in a 2px ink frame, with no shadow. The
 * selected option shows a `✓`, and the highlighted one is filled with `link`.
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
  /** Figma's `invalid=true`: error stripes under the trigger, a `×` after the label, and `errorMessage` in place of `description`. */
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
  /** Shown in the trigger, in `ink-3`, while nothing is selected. */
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
      // (`spacing/80`) like the Figma field. The field's own type is the description's, `ink-2`
      // serif text-base, and the error message's `error` while invalid; the label and the trigger
      // set their own.
      className={[
        cx(`
          preflight flex w-80 flex-col items-stretch gap-1.5 font-serif text-base font-normal text-ink-2
          data-invalid:text-error
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label !== undefined && (
        // The label is bold ink, with a `×` after it, in error mono, while the field is invalid.
        // The `×` is only a mark: `aria-invalid` and the error message carry the meaning.
        <Label className={cx(`flex items-center gap-1 font-serif text-base font-bold text-ink`)}>
          <span>{label}</span>
          {invalid && (
            <span aria-hidden="true" className={cx(`font-mono text-sm font-normal text-error`)}>
              ×
            </span>
          )}
        </Label>
      )}
      <SelectTrigger
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        data-invalid={dataAttr(Boolean(invalid))}
        onKeyDown={preventWhenDisabled}
        // The browser's button styles are reset by the Select's `preflight`. Figma's 1px stroke is
        // inside the box and not part of its layout, so the side padding is Figma's 12px less the
        // border (`px-2.75` is 11px + 1px). The state rules never match at the same time, so no
        // rule depends on the order of the stylesheet: disabled wins over invalid, open and hover;
        // open wins over hover; invalid has stripes where the others have the underline.
        //  - border: `rule` on three sides; hover is `ink-3`; disabled is a dashed `ink-3` box on all four.
        //  - fill: `paper`; open is `brand-wash`; disabled has none.
        //  - underline: `ink`; open is `brand`; invalid and disabled have none, invalid has stripes.
        // The placeholder is `ink-3`, from the Select's `data-placeholder`.
        className={cx(`
          flex h-10 w-full items-center gap-3 border px-2.75 pt-1.25 font-serif text-lg font-normal text-ink
          outline-none
          not-data-disabled:border-b-0 not-data-disabled:pb-1.5
          not-data-disabled:not-data-hovered:border-rule
          not-data-disabled:not-data-invalid:inset-shadow-underline
          not-data-disabled:not-data-invalid:not-data-open:inset-shadow-ink
          not-data-disabled:not-data-invalid:data-open:inset-shadow-brand
          not-data-disabled:not-data-open:bg-paper
          not-data-disabled:not-data-open:data-hovered:border-ink-3
          not-data-disabled:data-invalid:underline-stripes
          not-data-disabled:data-open:border-rule not-data-disabled:data-open:bg-brand-wash
          in-data-placeholder:text-ink-3
          data-disabled:pointer-events-none data-disabled:border-dashed data-disabled:border-ink-3
          data-disabled:bg-transparent data-disabled:pb-1.25 data-disabled:text-ink-3
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
        `)}
      >
        {/* The value or placeholder fills the trigger and truncates, as in Figma. */}
        <SelectValue placeholder={placeholder} className={cx(`min-w-0 flex-1 truncate text-left`)} />
        {/* Figma's "Caret": a 12px box (`spacing/3`) holding a triangle, `ink-2` and `ink-3` disabled; it points up while open. */}
        <span
          aria-hidden="true"
          className={cx(`
            size-3 shrink-0 text-ink-2
            in-data-disabled:text-ink-3
          `)}
        >
          <svg viewBox="0 0 12 12" focusable="false" className={cx(`size-3 fill-current`)}>
            <path d="M2 4h8l-4 4z" className={cx(`in-data-open:hidden`)} />
            <path
              d="M2 8h8l-4-4z"
              className={cx(`
                hidden
                in-data-open:inline
              `)}
            />
          </svg>
        </span>
      </SelectTrigger>
      {/* The description, `ink-2`, and the error message, `error`: both serif text-base/normal. */}
      {description !== undefined && !invalid && (
        <Description className={cx(`font-serif text-base font-normal text-ink-2`)}>{description}</Description>
      )}
      {errorMessage !== undefined && (
        <FieldError className={cx(`font-serif text-base font-normal text-error`)}>{errorMessage}</FieldError>
      )}
      <SelectPopover
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        placement="bottom start"
        offset={4}
        onKeyDown={closeOnTab}
        // Figma's "Listbox": `paper` in a 2px `ink` frame, square, with no shadow, as wide as the
        // Select. The UA popover styles (padding, border, colours) are reset by the Select's
        // `preflight`: the popover stays inside the Select's element.
        className={cx(`w-80 border-2 border-ink bg-paper font-serif text-ink`)}
      >
        {/* The column the options sit in, Figma's "Options": `spacing/1` of padding above and below. */}
        <div className={cx(`flex flex-col py-1`)}>{options}</div>
      </SelectPopover>
    </Comp0Select>
  );
}

export type SelectOptionProps = Comp0SelectOptionProps;

// The text of an option's children, which the Select knows the option by when there is no
// `textValue`: strings and numbers, and the children of elements, in order. Read from the
// consumer's children, so the `✓` the option adds is never part of it. Undefined when there is none.
function textOf(children: ReactNode): string | undefined {
  const parts: string[] = [];
  const walk = (node: ReactNode) => {
    if (typeof node === "string" || typeof node === "number") parts.push(String(node));
    else if (Array.isArray(node)) node.forEach(walk);
    else if (isValidElement<{ children?: ReactNode }>(node)) walk(node.props.children);
  };
  walk(children);
  const text = parts.join("").replace(/\s+/g, " ").trim();
  if (text === "") return undefined;
  return text;
}

/**
 * One option: `value` is what the Select reports, children are its label. The selected option has
 * a `✓` (mono text-xs/medium) after its label; it is `aria-hidden`, and `aria-selected` carries
 * the state.
 * Pointing at an option focuses it, as the arrow keys do, so the highlighted option is always
 * the focused one. A disabled option can't be focused or picked. A consumer's handlers run after
 * the focus and pointer ones.
 *
 * The option is known to the Select by its label: `textValue` when given, else the text of its
 * children (never the `✓`). Give `textValue` when the children's text isn't the label.
 */
export function SelectOption({ className, disabled, children, textValue, ...props }: SelectOptionProps) {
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
      textValue={textValue ?? textOf(children)}
      data-highlighted={dataAttr(isFocused && !disabled)}
      // The label is `ink`; highlighted (the option with focus) is `on-link` on `link`; selected
      // is `brand`; disabled is `ink-3` struck through (Figma draws a solid line). The rules never
      // match together: a disabled option is never highlighted or shown as selected, and a
      // highlighted one beats selected, so the stylesheet's order doesn't matter.
      className={[
        cx(`
          flex cursor-default items-center gap-2 px-3 py-2 font-serif text-lg font-normal outline-none
          not-data-disabled:not-data-highlighted:not-data-selected:text-ink
          not-data-disabled:not-data-highlighted:data-selected:text-brand
          not-data-disabled:data-highlighted:bg-link not-data-disabled:data-highlighted:text-on-link
          data-disabled:text-ink-3 data-disabled:line-through
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={cx(`min-w-0 truncate`)}>{children}</span>
      {/* Figma's "Check": the `✓`, after the label, in an 8px box in the option's colour. Only the
          selected option shows it. */}
      <span
        aria-hidden="true"
        className={cx(`
          hidden w-2 shrink-0 font-mono text-xs font-medium
          in-data-selected:block
        `)}
      >
        ✓
      </span>
    </Comp0SelectOption>
  );
}
