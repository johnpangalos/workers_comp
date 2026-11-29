import { Select } from "@workers-comp/ui";

const bodyParts = [
  { value: "head", label: "Head" },
  { value: "back", label: "Back" },
  { value: "shoulder", label: "Shoulder" },
  { value: "hand", label: "Hand" },
  { value: "knee", label: "Knee", disabled: true },
];

// The page the dark comparison drives (tests/select-dark.figma.spec.ts): Figma's "Select dark"
// frame, a 24px-padded column on `paper` in the Dark mode (`data-theme="dark"`, whatever the
// system's mode is), with the valid and the invalid field, an open trigger and the listbox.
export default function FigmaDark() {
  return (
    <div data-theme="dark" data-figma="dark" className="flex w-fit flex-col gap-6 bg-paper p-6">
      <Select
        label="body.part"
        placeholder="Choose one"
        description="Where the injury is."
        items={bodyParts}
        data-figma="field-false"
      />
      <Select
        label="body.part"
        placeholder="Choose one"
        description="Where the injury is."
        errorMessage="Choose the injured body part."
        invalid
        items={bodyParts}
        data-figma="field-true"
      />
      {/* One Select is both the open trigger and the listbox: the spec opens it with a click, with
          Back selected. */}
      <Select aria-label="Body part" defaultValue="back" items={bodyParts} data-figma="open" />
      {/* Figma draws the listbox as the column's fourth child, 232px tall. Opened, the real
          popover floats out of the flow 4px under its trigger, so this spacer keeps the column
          the height Figma's is. */}
      <div aria-hidden="true" className="h-58" />
    </div>
  );
}
