# Feature Flow: workers_comp

<!-- The project file for feature-flow-lite and figma-flow. Edit it like a CLAUDE.md: anything
here holds for every run in this repo. Keep it short; a line nobody would act on is noise. -->

## Kind

Library: a React 19 component library (`@workers-comp/ui`, TypeScript, Tailwind v4 compiled to
plain CSS) with a React Router 8 playground, in a pnpm workspace. Figma-driven.

## Checks

- Full: `pnpm format:check`
- Full: `pnpm lint`
- Full: `pnpm typecheck`
- Full: `pnpm test`
- Full: `pnpm build`
- Full: `pnpm test:figma` (CI runs it on macOS: on Linux, Chromium lays text out differently)
- Targeted: `pnpm --filter @workers-comp/ui exec vitest run src/<component>/<component>.test.tsx`
- Targeted, for anything that started from Figma: `pnpm test:figma <component>` (no `--`; it
  passes the filter through literally)
- Run it: `pnpm playground`, then http://localhost:5173/<component>/<page>
- `pnpm test:figma` can't launch Chromium inside Claude Code's sandbox (`bootstrap_check_in ...
  Permission denied`); the orchestrator runs it unsandboxed, subagents skip it.

## Conventions

- New component: `packages/ui/src/<component>/<component>.tsx` and `.test.tsx`, an export in
  `packages/ui/src/index.ts`, example pages in `apps/playground/app/examples/<component>/`, a
  row in CLAUDE.md's components table, and a changeset in `.changeset/` (`minor`).
- Change to what a component ships: a changeset (`patch` for a fix), and its Figma test still
  passing.
- This file, and CLAUDE.md beyond its components table, change only in their own `docs:` PR:
  they always wait for a person, so a convention learned while building goes in a follow-up PR
  and the code PR merges by itself.
- Commit messages and PR titles are Conventional Commits; CI checks PR titles.
- The PR description follows `.github/pull_request_template.md`; its "For review and decision
  agents" disclosure gets the run's acceptance criteria, each check's result line, the
  reviewer's findings (fixed and open) and what wasn't covered, from the report.

## Standing criteria

- The existing test suite still passes.
- Figma decides: no approximated values, and a design that looks wrong is reported, not fixed
  in code.
- Tailwind theme utilities only, no arbitrary values. Component classes are inline, passed
  through `cx(…)` bound to `tailwind.module.css`, selecting on `data-*` attributes.
- Behaviour comes from comp0 (`@comp0/react`); no second headless library.
- A consumer's `className` is appended as is and overrides the component.

## Reviewer checklist

- The change follows the patterns around it; anything `button.tsx` does that the new code
  should and doesn't is a finding.
- Keyboard: reachable with Tab, activated with Enter and Space, a visible focus ring only for
  keyboard focus, nothing fires when disabled. A link (Badge, Chip) activates with Enter only,
  as native links do; Space is for buttons.
- Every node in the Figma export is covered by the measurement; every state the design draws
  is reached the way a person reaches it; nothing in the diff loosens the comparison or edits
  an export or lint file by hand. A new entry in `lint-ignore.json` has a reason that holds up.
- `CHANGELOG.md` and versions are untouched: Changesets owns them.

## Risky paths

- `.github/workflows/` and `.github/scripts/`: they run with write tokens and spend API credit;
  probe the scripts end to end against a fake GitHub and Claude API (`GITHUB_API_URL`,
  `ANTHROPIC_BASE_URL`), as well as their unit tests.
- `.claude/hooks/`: they run on every edit on the owner's machine.

## Figma

- Source: [Workers Comp Design System](https://www.figma.com/design/5OcRRw5a7qZGsgC43FjCp9),
  file key `5OcRRw5a7qZGsgC43FjCp9`. One page per component.
- Mapping: CLAUDE.md, "Turning Figma into code". Tokens are checked against the theme by
  `packages/ui/src/theme.test.ts` from the snapshot in `packages/ui/src/figma-tokens.json`.
- Lint, before the export: `apps/playground/figma/lint-node.js`, run through `use_figma` on the
  same ids as the export, saved to `apps/playground/figma/<name>-lint.json`. A finding is fixed
  in Figma or accepted with a reason in `apps/playground/figma/lint-ignore.json`, never worked
  around in code; CLAUDE.md step 1 has the details. `pnpm test:figma` checks it.
- Export: the figma-flow skill carries the scripts. Its `export-node <node id> [<node id>…]`
  result is saved to `apps/playground/figma/<name>.json`; several ids go in one file, and a
  node that lays out children also gets its gap, padding and an entry per child. Its
  `export-tokens` refreshes `packages/ui/src/figma-tokens.json`.
- Motion: export-node doesn't read prototype transitions. A component that animates gets a
  Smart Animate reaction in Figma, exported with `apps/playground/figma/export-motion.js` (run
  through `use_figma`) to `apps/playground/figma/<name>-motion.json`, and a spec that checks the
  CSS transition's duration and curve against it (`button.motion.spec.ts`). Pick a curve Tailwind
  has (`ease-in-out` is cubic-bezier(0.4, 0, 0.2, 1)), so the code stays on theme utilities.
  export-motion also exports manual keyframe tracks on layers, named `<variant> > <layer>`. A CSS
  animation is checked against them by pausing it and sampling it at the keyframes
  (`button.motion.spec.ts`, the press). Tailwind's `ease-in-out` isn't symmetric, so a looping
  there-and-back track is a full-cycle `@keyframes`, not `alternate`.
- Measure: `pnpm test:figma`, specs in `apps/playground/tests/` calling `expectToMatchFigma`.
  `figma-tokens.spec.ts` checks every export's `tokens` against `figma-tokens.json`, and
  `figma-helper.spec.ts` tests the measuring helper itself.
- Exports are format 2: fields at their default are left out and `loadFigmaNodes` puts them
  back. Each component is its own `use_figma` call, because a result over 48KB is refused.
- Page: `apps/playground/app/examples/<component>/figma.tsx`, served at
  `/<component>/figma` by `pnpm playground`.
- Dark mode: a frame on the component's page holding one instance per variant, with the frame's
  Theme mode set to Dark (`setExplicitVariableModeForCollection`), exported as a page export to
  `apps/playground/figma/<name>-dark.json` with its own spec. lint-node accepts the frame and
  INSTANCE roots, and lints only an instance's overrides. Each instance's entry carries its
  `variant`. The spec renders the page dark and measures it with `expectPageToMatchFigma`, one
  instance per test, reaching hover and focus the way a person does. A ring frame inside an
  instance is `skip()`ped there and checked as the element's `outline` in a test of its own.
  Labels are `span` elements, so their text colour can be measured.
- A component export goes one level deep. When a component nests a frame (Card's body), also
  export a page frame for each Theme mode, which goes all the way down, and measure through it.
- A layer behind the label that the export lists as `unmeasured` (the Button's press shape) is
  exported on its own, to `<name>-press.json`, and measured against a real child element.
- An icon: its box is bound to a spacing variable and measured. The glyph's stroke weight and
  path size are icon geometry, with no variable to bind; they go in `lint-ignore.json` with that
  reason.
- A 2px stroke has no border-width variable in Figma, so lint flags it. It is accepted in
  `lint-ignore.json`, because Tailwind's `border-2` is a bare width; the designer may want to add
  a variable instead.
- A frame whose stroke is a CSS border has `strokesIncludedInLayout` set in Figma, so its padding
  starts inside the stroke, as in CSS, and binds to whole spacing values.
- A stroke outside the layout that children lie over (the TabList's line) is a CSS border, with the
  children pulled over it by a negative margin. expectToMatchFigma subtracts how far children
  reach past the content edge.
- An underline is an inset shadow, so its colour can follow the state: `inset-shadow-underline`
  with `inset-shadow-ink` or `inset-shadow-brand`, matching the Figma effect style of the same name.
- A focus ring Figma draws as a separate, even, stroke-only frame around the box is measured as
  the box's CSS `outline` (width, offset, colour). Any other absolutely positioned child is listed
  in `unmeasured`, and the helper fails on it.
- Can't be measured: positions across text-hugging siblings, whose fractions of a pixel add up,
  so a container's width is compared only when it holds one of them.
  Widths that hug text are allowed under 1px of difference. Figma rounds each text's width up
  to a whole pixel, so when an option hugs two texts (a label and a mono glyph), the glyph gets a
  fixed-width frame bound to a spacing variable.
- A baseline-aligned row whose label is a child text (CardDetail) is measured with `label: null`
  in the component spec, with the reason in a comment, and its texts in the page exports.
- Measured exactly, though they look like exceptions: a label's x is where its text starts (after
  a leading dot or icon, not the padding), and radii are clamped to half the box on both sides,
  so `rounded-full` matches Figma's `radius/full` (9999). A label's y is where its line box
  starts, so a row with `items-center` centres the label across a fixed height, as Figma's
  centred auto layout with no vertical padding does (Badge, Button); a text input's label is one
  line centred in its content box, as the browser lays it out.
- A `flex` class beats the `hidden` attribute comp0 puts on a closed part (a TabPanel): hide
  it with a class on the state too (`not-data-selected:hidden`) and check `display: none` in
  the spec.
- In this Figma file a text decoration on labels linked to one text property is shared by every
  linked label. Underline or strike one variant with a text style that carries the decoration
  (`serif/text-lg/normal/line-through`), or unlink that label and bind it to the font variables.
- A field's error message sits in its own auto-layout frame (as TextField's does), because a bare
  text child becomes the root entry's label in the export. Valid variants hide the frame, not the
  text, and the hidden frame's width is bound.
- Read-only is the native `readOnly` attribute, styled with the `read-only:` and `not-read-only:`
  variants: comp0 has no read-only state. comp0's Label emits no data attributes, so pass
  `data-disabled` with `dataAttr` yourself.
- A spec that reads an element some variants don't mount checks `count()` first; `textContent()`
  on a missing element waits until the test times out.
- A border that is always on keeps Button's reset minus `border-0`, which would
  zero it; `border-0` is only for a border that some variants add.
- New colours: add the whole Tailwind scale to Figma's Colors collection (v4 values, OKLCH
  converted to sRGB) and refresh `figma-tokens.json`; never a single shade.
