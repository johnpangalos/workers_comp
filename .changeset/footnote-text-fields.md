---
"@workers-comp/ui": major
---

`TextField` and `TextArea` take the Footnote style: a bold serif label (Crimson Pro, 16px), serif text in the field, a 1px rule on three sides and a 2px ink underline, a brand underline on a brand-wash fill with a dotted ring when focused, error stripes and a × after the label while `invalid`, and dashed edges when `readOnly` or `disabled`. Their colours are the theme's roles (`text-ink`, `bg-paper`, `border-rule`, …), so they turn dark with the system or with `data-theme="dark"`. `TextField` is 40px tall; `TextArea` is at least 112px tall, can't be resized by hand, and with `maxLength` shows a "12 / 500" count next to its description.

To migrate: load Crimson Pro and Fira Code in your app, as the Footnote theme needs; a `className` that overrode the old gray or `font-sans` classes no longer has anything to override; `TextArea` is now 320px wide like `TextField` (pass `className="w-full"` to keep it filling its container); and its `value` and `defaultValue` take only a string. While invalid, the label's text includes the ×, so tests that find the field by `getByLabelText("…")` with an exact string should use `getByRole("textbox", { name: "…" })`.
