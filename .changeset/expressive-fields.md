---
"@workers-comp/ui": minor
---

`TextField` and `TextArea` follow the restyled Figma fields: roomier (an 8px gap, 16px padding, 16px text), a 56px pill-shaped TextField and a 128px-tall TextArea with rounder corners, stone greys with a fuchsia hover, and a bolder focus state, a 2px fuchsia border (red when invalid) whose corners spring tighter (no motion under `prefers-reduced-motion`). The props are unchanged; the fields are taller than before, so check layouts that sized around the old 38px field.
