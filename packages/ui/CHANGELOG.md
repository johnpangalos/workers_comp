# @workers-comp/ui

## 0.2.0

### Minor Changes

- dc6af4a: Adds `Alert`, the Figma Alert: a static notice with a `title` and a description (`children`) in one of four tones, `info`, `success`, `warning` and `error`. It fills its container and has no role by default; pass `aria-live="polite"` or `role="alert"` when it appears in answer to something the person did.
- 60a9e16: Adds `Card` in the Footnote style, a square box with a 2px ink top edge, a 1px rule around its body, serif type and role colours that follow light and dark mode. Its parts are `CardHeader`, `CardMeta`, `CardCode`, `CardTitle`, `CardDate`, `CardDescription`, `CardContent`, `CardDetails`, `CardDetail` (with a `term`) and `CardFooter`; pass `selected` to draw the selected card with a 2px brand edge, and mark the selection for assistive technology with `aria-current`.
- c2babce: Alert now draws in the Footnote style (a 2px ink frame, a 14px band of 120° stripes in the tone's colour, Crimson Pro type, which your app must load) and adds `variant="banner"`, a full-width alert for a message that has to stop the reader. Existing props are unchanged.
- c68bc9f: `Badge` follows the Footnote style of the Figma Badge: a square mono label with a 1px border, in one of five `status`es (`open`, the default, `pending`, `on-hold`, `denied` or `closed`). To migrate, replace `color` and `dot` with `status`: there is no colour to pick any more, so choose the status that fits, and `on-hold` is the only one with a swatch, which replaces the dot. `BadgeColor` is now `BadgeStatus`.
- ff1df0e: `Chip` follows the Footnote design: a square, bordered box with a serif label, a check before the label of a `current` chip, a dotted outline for keyboard focus, and a dashed, unfilled look when `disabled`. It has no pressed state and no transition any more; its props are unchanged.
- 9d6f3e0: `Button` takes the Footnote style: Crimson Pro bold, 40px tall, a 2px edge and 12px corners, in the theme's colours by role, so it follows light and dark mode. The variants are `filled` (default), `outlined`, `text` (underlined) and the new `destructive`; while held, a shape behind the label breathes (it holds still under `prefers-reduced-motion`), and focus shows a dotted outline. To migrate, drop `size` (there is one size now) and replace `variant="tonal"` with `"filled"` or `"outlined"` and `variant="accent"` with `"filled"`; the old values and `ButtonSize` no longer type-check. Load Crimson Pro in your app.
- 1f5fd2e: `TextField` and `TextArea` take the Footnote style: a bold serif label (Crimson Pro, 16px), serif text in the field, a 1px rule on three sides and a 2px ink underline, a brand underline on a brand-wash fill with a dotted ring when focused, error stripes and a × after the label while `invalid`, and dashed edges when `readOnly` or `disabled`. Their colours are the theme's roles (`text-ink`, `bg-paper`, `border-rule`, …), so they turn dark with the system or with `data-theme="dark"`. `TextField` is 40px tall; `TextArea` is at least 112px tall, can't be resized by hand, and with `maxLength` shows a "12 / 500" count next to its description.
  
  To migrate: load Crimson Pro and Fira Code in your app, as the Footnote theme needs; a `className` that overrode the old gray or `font-sans` classes no longer has anything to override; `TextArea` is now 320px wide like `TextField` (pass `className="w-full"` to keep it filling its container); and its `value` and `defaultValue` take only a string. While invalid, the label's text includes the ×, so tests that find the field by `getByLabelText("…")` with an exact string should use `getByRole("textbox", { name: "…" })`.
- 094d11f: Add the Footnote style's theme: Crimson Pro (`font-serif`) and Fira Code (`font-mono`), the yellow scale, and colours by role (`bg-paper`, `text-ink`, `bg-brand`, `text-link` and more) that switch to dark with the system or with `data-theme="dark"`. No component uses them yet. Load Crimson Pro and Fira Code in your app to use them.
- 6132a32: Add `Link`, an inline link in the Footnote style with an `external` arrow, and `Tooltip`, a dotted-underlined word that shows a tip above it on hover, keyboard focus or tap. Both set their text in Crimson Pro and Fira Code, so load those in your app.
- 868c2cc: Restyle the Select in the Footnote style: Crimson Pro type, square edges, colours by role (so it follows Light and Dark), a `✓` after the selected option's label, a small triangle caret that points up while open, and a 2px ink frame around the listbox. Nothing changes in the props. Migration: the look is different (the trigger is 40px tall with an ink underline, an invalid Select shows error stripes and a `×` after its label, a disabled one is dashed), so check any layout or screenshot that depended on the old one, and give `textValue` to a `SelectOption` whose children's text isn't its label. Load Crimson Pro and Fira Code in your app.
- e09c98e: `Tabs` takes the Footnote style: serif labels, a 2px ink line under the list with a 4px brand underline on the selected tab (both stay visible under a hovered tab), a dotted focus ring for keyboard focus only, and colours by role that follow `data-theme="dark"`. Props are unchanged.

### Patch Changes

- 032766a: TabList and TextArea line their children up at the start of the cross axis (`items-start`), as Figma lays them out, instead of stretching them. Nothing moves for tabs of equal height. A TextArea's label and messages now hug their text instead of spanning the field's width.

## 0.1.1

### Patch Changes

- 2a2459c: Components draw the same in apps without Tailwind: each one resets the browser's own defaults on its outermost element and everything inside it, so the ghost `Button` no longer shows the browser's grey background. Content you put inside a component, such as a `TabPanel`'s, starts from the same reset, though native checkboxes, radios and selects keep their browser look, and your own CSS still overrides it.

## 0.1.0

### Minor Changes

- 6feb9f1: Add `Badge` (color: gray | fuchsia | red | amber | green | teal | blue | violet | pink, with an optional dot), matching the Figma component. Give it `href` or `as` to make it a link with a keyboard focus ring; `className` overrides it.
- db28eac: Add `Button` (variant: default | outline | ghost, size: default | sm), matching the Figma component. Styles ship as plain CSS: import `@workers-comp/ui/styles.css` once, no Tailwind needed, and override anything with `className`.
- 581a44c: Add `Chip`, matching the Figma component: a pill for a section link, a medium label on a filled, fully rounded container. `muted` marks a day you're out and `current` marks the section you're in (`aria-current`); give it `href` or `as` to make it a link with a keyboard focus ring, and `className` overrides it. Hovering and pressing it each darken the fill a step.
- d847e61: `buttonClassName`, `badgeClassName`, `chipClassName`, `tabsClassName`, `tabListClassName`, `tabClassName` and `tabPanelClassName` are no longer exported. To style another element like a component, render the component itself (`Button`, `Badge` and `Chip` take `as` or `href`), or use your own classes; the components look and behave as before.
- 5c555e5: Add `Select` and `SelectOption`, matching the Figma components: a labelled single select whose trigger shows the chosen option (or a `placeholder`) and opens a listbox, with an optional `description`, and an `errorMessage` that replaces it while `invalid`. Give the options as `items` or as `SelectOption` children; it works with the keyboard (Tab, Enter or Space, the arrow keys, type-ahead, Escape), submits its value under `name` in a form, and `className` overrides it.
- fcc2a2e: Add `Tabs`, `TabList`, `Tab` and `TabPanel`, matching the Figma component: a tab list with a panel per tab, following the WAI-ARIA tabs pattern (arrow keys, Home and End, disabled tabs skipped). Control the selected tab with `value` and `onValueChange`, or start it with `defaultValue`; `className` overrides any of the four.
- d953300: Add `TextArea`, matching the Figma component: a labelled multi-line input with an optional `description` and an `errorMessage` that shows, and is announced, while `invalid`. It is at least 96px tall, as in Figma, and `rows={4}` or more makes it taller; every other prop (`placeholder`, `name`, `value`, `onChange`, `disabled`, …) goes to the native textarea, and `className` overrides the field.
- 6b13603: Add `TextField`, matching the Figma component: a labelled single-line input with an optional `description` and an `errorMessage` shown while `invalid`, its label, description and error wired to the input for screen readers. Use it controlled with `value` and `onChange` (called with the new value) or uncontrolled with `defaultValue`; `disabled`, `required` and the input's own props (`name`, `type`, `placeholder`, `autoComplete`, `ref`…) go to the input, and `className` overrides the field's width.

### Patch Changes

- 4734452: `styles.css` now declares `--default-border-width: 1px` with the other theme variables, matching the Figma variable the outline `Button`'s border is bound to. Borders look the same; nothing else changes.
