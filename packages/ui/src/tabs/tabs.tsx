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
 * Mirrors the Figma "Tabs" component family (Workers Comp Design System, page "Tabs", node 18:23):
 * `Tabs` holds a `TabList` of `Tab`s and a `TabPanel` per tab. Each part wraps the comp0 part of
 * the same name and adds classes. Behaviour (roles, arrow keys, Home and End, the tab order) comes
 * from comp0. The Tab's hover and focus ring come from this package's hooks, which report
 * `data-hovered` and `data-focus-visible`. Every part appends `className` after its own classes.
 *
 * The tabs are a connected group: Figma's Tab variants have `position` (first, middle, last) and
 * `neighbor` (none, before, after) properties, which are not props. Like `state`, they come from
 * the DOM, where the tabs are siblings inside the tablist: `position=first` is `:first-child` (its
 * start corners are pill-shaped), `position=last` is `:last-child` (its end corners),
 * `neighbor=before` is the tab right after the selected one (`[data-selected] + tab`: its start
 * corners tighten to `rounded-sm`), and `neighbor=after` the tab right before it
 * (`:has(+ [data-selected])`: its end corners). They follow the selection, and a disabled neighbour
 * tightens too. The selected tab is pill-shaped all round, wherever it sits. So the tabs must be
 * the tablist's only children: a separator inside it takes the first or last tab's place, and a
 * wrapper round each tab (a tooltip's span) makes every tab first and last.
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
      className={[cx(`preflight flex flex-col items-start gap-4`), className].filter(Boolean).join(" ")}
    />
  );
}

export function TabList({ className, ...props }: TabListProps) {
  return (
    <Comp0TabList
      {...props}
      // A row of tabs 2px apart, with no track of its own: the tabs' corners make the group.
      className={[cx(`inline-flex items-start gap-0.5`), className].filter(Boolean).join(" ")}
    />
  );
}

/**
 * A consumer's `onClick` runs first; calling `preventDefault()` in it keeps the tab from being selected.
 * The hover and focus hooks merge before the consumer's handlers, so a consumer's `preventDefault()`
 * can't stop them and leave `data-hovered` or `data-focus-visible` stale.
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
      // The native button is reset by the Tabs' `preflight`. Corners are logical (`rounded-s-*`,
      // `rounded-e-*`), so a right-to-left list mirrors: `lg` inside the group, pill-shaped at its
      // ends, `sm` facing the selected tab, and pill-shaped all round on the selected tab. The
      // first and last rules and the neighbour rules never meet on one corner (a first tab has no
      // tab before it), and the selected tab's rule is the same pill as first and last.
      //
      // A disabled tab is gray, and never reports hover; its colours are stacked on the selected
      // ones, so they win on a selected disabled tab too. Hover selects on `not-data-selected`, so
      // the selected tab keeps its fill and its spring when hovered.
      //
      // Motion, from Figma's prototype (figma/tabs-motion.json): default to hover is Smart Animate
      // over 150ms on Tailwind's ease-in-out; hover to selected is a spring, the theme's
      // `ease-spring` over its 400ms, which springs the corners and fill (and the neighbours' corners).
      className={[
        cx(`
          inline-flex items-center justify-center rounded-s-lg rounded-e-lg bg-fuchsia-100 px-4 py-2.5
          font-sans text-sm font-semibold text-fuchsia-950 transition-colors-radius duration-400 ease-spring
          outline-none
          first:rounded-s-pill-sm
          last:rounded-e-pill-sm
          data-disabled:pointer-events-none data-disabled:bg-gray-100 data-disabled:text-gray-400
          data-focus-visible:outline-2 data-focus-visible:outline-offset-2
          data-focus-visible:outline-fuchsia-600 data-focus-visible:outline-solid
          not-data-disabled:not-data-selected:data-hovered:bg-fuchsia-200
          not-data-disabled:not-data-selected:data-hovered:duration-150
          not-data-disabled:not-data-selected:data-hovered:ease-in-out
          data-selected:rounded-s-pill-sm data-selected:rounded-e-pill-sm data-selected:bg-fuchsia-700
          data-selected:text-white
          data-selected:data-disabled:bg-gray-100 data-selected:data-disabled:text-gray-400
          motion-reduce:transition-none
          has-[+[data-selected]]:rounded-e-sm
          [[data-selected]+&]:rounded-s-sm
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
      // The `hidden` attribute is `display: none`, but the `flex` class beats it, so an unselected
      // panel hides itself with `not-data-selected:hidden`.
      className={[
        cx(`
          flex flex-col items-start p-6 text-sm font-normal text-gray-700
          not-data-selected:hidden
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
