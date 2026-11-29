---
"@workers-comp/ui": minor
---

`Button` takes the Footnote style: Crimson Pro bold, 40px tall, a 2px edge and 12px corners, in the theme's colours by role, so it follows light and dark mode. The variants are `filled` (default), `outlined`, `text` (underlined) and the new `destructive`; while held, a shape behind the label breathes (it holds still under `prefers-reduced-motion`), and focus shows a dotted outline. To migrate, drop `size` (there is one size now) and replace `variant="tonal"` with `"filled"` or `"outlined"` and `variant="accent"` with `"filled"`; the old values and `ButtonSize` no longer type-check. Load Crimson Pro in your app.
