import { Select, SelectOption } from "@workers-comp/ui";

const states = ["default", "hover", "focus", "disabled", "open"] as const;

const bodyParts = [
  { value: "head", label: "Head" },
  { value: "back", label: "Back" },
  { value: "shoulder", label: "Shoulder" },
  { value: "hand", label: "Hand" },
  { value: "knee", label: "Knee", disabled: true },
];

// The page the Figma comparison drives (tests/select.figma.spec.ts), on `paper` with the Figma text,
// each Select in a wrapper the spec can find: a trigger per SelectTrigger variant (state and invalid),
// a Select whose options are the SelectOption states (hugging their label, as in Figma) and a second
// with one selected option the spec points at (selected and highlighted), the Listbox's Select, and
// the field in both Select variants. The spec puts each in its Figma state the way a person would.
export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-6 bg-paper p-8">
      {(["false", "true"] as const).flatMap((invalid) =>
        states.map((state) => (
          <div key={`${state}-${invalid}`} data-figma-trigger={`${state}-${invalid}`}>
            <Select
              aria-label="Injury"
              defaultValue="lower-back"
              invalid={invalid === "true"}
              disabled={state === "disabled"}
              items={[
                { value: "lower-back", label: "Lower back" },
                { value: "upper-back", label: "Upper back" },
              ]}
            />
          </div>
        )),
      )}
      <div data-figma="options">
        {/* Figma's SelectOption variants hug their label; in a listbox an option fills it. These
            hug, so the spec compares their width as well. */}
        <Select aria-label="Option states" defaultValue="selected">
          <SelectOption value="default" className="self-start">
            Option
          </SelectOption>
          <SelectOption value="highlighted" className="self-start">
            Option
          </SelectOption>
          <SelectOption value="selected" className="self-start">
            Option
          </SelectOption>
          <SelectOption value="disabled" disabled className="self-start">
            Option
          </SelectOption>
        </Select>
      </div>
      <div data-figma="options-selected">
        {/* The one option is the selected one, and the spec points at it: selected and highlighted. */}
        <Select aria-label="Selected and highlighted" defaultValue="selected-highlighted">
          <SelectOption value="selected-highlighted" className="self-start">
            Option
          </SelectOption>
        </Select>
      </div>
      <div data-figma="listbox">
        <Select aria-label="Body part" defaultValue="back" items={bodyParts} />
      </div>
      <div data-figma="field-false">
        <Select
          label="body.part"
          placeholder="Choose one"
          description="Where the injury is."
          items={bodyParts}
        />
      </div>
      <div data-figma="field-true">
        <Select
          label="body.part"
          placeholder="Choose one"
          description="Where the injury is."
          errorMessage="Choose the injured body part."
          invalid
          items={bodyParts}
        />
      </div>
    </div>
  );
}
