---
"@workers-comp/ui": major
---

`Badge` follows the Footnote style of the Figma Badge: a square mono label with a 1px border, in one of five `status`es (`open`, the default, `pending`, `on-hold`, `denied` or `closed`). To migrate, replace `color` and `dot` with `status`: there is no colour to pick any more, so choose the status that fits, and `on-hold` is the only one with a swatch, which replaces the dot. `BadgeColor` is now `BadgeStatus`.
