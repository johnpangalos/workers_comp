---
"@workers-comp/ui": minor
---

Restyle the Select in the Footnote style: Crimson Pro type, square edges, colours by role (so it follows Light and Dark), a `✓` after the selected option's label, a small triangle caret that points up while open, and a 2px ink frame around the listbox. Nothing changes in the props. Migration: the look is different (the trigger is 40px tall with an ink underline, an invalid Select shows error stripes and a `×` after its label, a disabled one is dashed), so check any layout or screenshot that depended on the old one, and give `textValue` to a `SelectOption` whose children's text isn't its label. Load Crimson Pro and Fira Code in your app.
