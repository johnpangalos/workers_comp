import type { ComponentProps, ElementType } from "react";
import { dataAttr, mergeProps, useFocusRing, useHover } from "@comp0/core";
import {
  Tab as Comp0Tab,
  type TabListProps as Comp0TabListProps,
  TabList as Comp0TabList,
  type TabPanelProps as Comp0TabPanelProps,
  TabPanel as Comp0TabPanel,
  type TabProps as Comp0TabProps,
  type TabsProps as Comp0TabsProps,
  Tabs as Comp0Tabs,
} from "@comp0/react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";

/**
 * Mirrors the Figma "Tabs" component family in the Footnote style (Workers Comp Design System, page
 * "Tabs", node 18:23; its dark mode is frame 249:432): `Tabs` holds a `TabList` of `Tab`s and a
 * `TabPanel` per tab. Each part wraps the comp0 part of the same name and adds classes. The colours
 * are the theme's roles (`text-ink`, `bg-wash`, `border-brand`), so a Tabs under
 * `data-theme="dark"` follows the dark mode. Behaviour (roles, arrow keys, Home and End, the tab
 * order) comes from comp0. The Tab's hover and focus ring come from this package's hooks, which
 * report `data-hovered` and `data-focus-visible`. Every part appends `className` after its own
 * classes.
 */

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type TabsProps<TElement extends ElementType = "div"> = Omit<
  ComponentProps<TElement>,
  "defaultValue" | "onChange"
> & {
  /** The element to render; a `div` by default. */
  as?: TElement;
  /** The selected tab's value. Controlled: give it with `onValueChange`, or the Tabs stays on it. */
  value?: string;
  /** The tab selected at first, for an uncontrolled Tabs. */
  defaultValue?: string;
  /** Called with the value of the tab the user selects. */
  onValueChange?: (value: string) => void;
};

export type TabListProps = Comp0TabListProps;
export type TabProps = Comp0TabProps;
export type TabPanelProps = Comp0TabPanelProps;

export function Tabs<TElement extends ElementType = "div">({
  as,
  className,
  onValueChange,
  ...props
}: TabsProps<TElement>) {
  return (
    <Comp0Tabs
      {...(props as Comp0TabsProps)}
      as={as ?? "div"}
      onChange={onValueChange}
      // A column of the list and its panel, hugging their content.
      className={[cx(`preflight flex flex-col items-start`), className].filter(Boolean).join(" ")}
    />
  );
}

export function TabList({ className, ...props }: TabListProps) {
  return (
    <Comp0TabList
      {...props}
      // The 2px line under the tabs, in ink. The tabs hang over it (see Tab), so the list is 40 tall.
      className={[cx(`inline-flex items-start border-b-2 border-solid border-ink`), className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

/**
 * A consumer's `onClick` runs first; calling `preventDefault()` in it keeps the tab from being selected.
 * The hover and focus hooks merge before the consumer's handlers, so a consumer's `preventDefault()`
 * can't stop them and leave `data-hovered` or `data-focus-visible` stale.
 *
 * A tab is 40 tall: its label sits 8px from the top. Every tab hangs 2px over its list's line
 * (`-mb-0.5`). The selected tab's 4px brand underline is its bottom border, with 4px less padding
 * below the label, so the tab's bottom edge is the list's. A disabled tab never reports hover, so
 * it never fills; the focus ring is the outline, drawn only for keyboard focus.
 */
export function Tab({ className, disabled, ...props }: TabProps) {
  const { focusProps, isFocusVisible } = useFocusRing({ disabled });
  const { hoverProps, isHovered } = useHover({ disabled });
  return (
    <Comp0Tab
      {...(mergeProps(focusProps, hoverProps, props) as TabProps)}
      disabled={disabled}
      data-hovered={dataAttr(isHovered && !disabled)}
      data-focus-visible={dataAttr(isFocusVisible)}
      // The native button is reset by the Tabs' `preflight`. Each tab draws its own piece of the
      // list's line (ink, or the selected tab's brand underline) over the list's own border, so a
      // hovered tab's fill never hides it. A selected disabled tab keeps the disabled colours, and a
      // hovered selected tab keeps its brand label.
      className={[
        cx(`
          -mb-0.5 inline-flex items-center justify-center border-b-2 border-solid border-ink px-4 pt-2 pb-1.5
          font-serif text-base font-bold text-ink-2 outline-none
          data-disabled:pointer-events-none data-disabled:text-ink-3 data-disabled:line-through
          data-focus-visible:outline-2 data-focus-visible:-outline-offset-4 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          data-hovered:bg-wash
          not-data-selected:data-hovered:text-ink
          data-selected:border-b-4 data-selected:border-brand data-selected:pb-1 data-selected:text-brand
          data-selected:data-disabled:text-ink-3
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export function TabPanel({ className, ...props }: TabPanelProps) {
  return (
    <Comp0TabPanel
      {...props}
      // The body text: 18px serif in ink, 20px above and 4px below. The `hidden` attribute is
      // `display: none`, but the `flex` class beats it, so an unselected panel hides itself with
      // `not-data-selected:hidden`.
      className={[
        cx(`
          flex flex-col items-start pt-5 pb-1 font-serif text-lg font-normal text-ink
          not-data-selected:hidden
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
