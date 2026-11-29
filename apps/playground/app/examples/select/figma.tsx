import { Select, SelectOption } from "@workers-comp/ui";

const states = ["default", "hover", "focus", "disabled", "open"] as const;

const bodyParts = [
  { value: "head", label: "Head" },
  { value: "back", label: "Back" },
  { value: "shoulder", label: "Shoulder" },
  { value: "hand", label: "Hand" },
  { value: "knee", label: "Knee", disabled: true },
];

// The page the Figma comparison drives (tests/select.figma.spec.ts), on white with the Figma text,
// each Select in a wrapper the spec can find: a trigger per SelectTrigger variant (state and invalid),
// a Select whose options are four SelectOption states (hugging their label, as in Figma), a second
// one for the selected option with the pointer on it (state=selected-highlighted), the Listbox's
// Select, and the field in both Select variants. The spec puts each in its Figma state the way a person would.
export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-6 bg-white p-8">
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
        {/* Figma's SelectOption/state=selected-highlighted: the selected option with the pointer on
            it, so it has focus. */}
        <Select aria-label="Selected option state" defaultValue="selected-highlighted">
          <SelectOption value="default" className="self-start">
            Option
          </SelectOption>
          <SelectOption value="selected-highlighted" className="self-start">
            Option
          </SelectOption>
        </Select>
      </div>
      <div data-figma="listbox">
        <Select label="Body part" defaultValue="back" items={bodyParts} />
      </div>
      {/* Not in Figma, for the states the spec checks beyond the export: a selected label too long
          for the trigger, and a consumer's classes on the Select and an option. */}
      <div data-figma="long">
        <Select
          aria-label="Long"
          defaultValue="long"
          items={[
            {
              value: "long",
              label: "Upper and lower back, both shoulders, the left hand and the right knee",
            },
          ]}
        />
      </div>
      <div data-figma="overrides" className="w-96">
        <Select aria-label="Overrides" className="w-full" defaultValue="plain">
          <SelectOption value="plain">Plain</SelectOption>
          <SelectOption value="square" className="rounded-none">
            Square
          </SelectOption>
        </Select>
      </div>
      <div data-figma="field-false">
        <Select
          label="Body part"
          placeholder="Select a body part"
          description="Where the injury is."
          items={bodyParts}
        />
      </div>
      <div data-figma="field-true">
        <Select
          label="Body part"
          placeholder="Select a body part"
          description="Where the injury is."
          errorMessage="Choose the injured body part."
          invalid
          items={bodyParts}
        />
      </div>
    </div>
  );
}
