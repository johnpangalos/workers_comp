import { TextArea } from "@workers-comp/ui";

const states = ["default", "hover", "focus", "readonly", "disabled"] as const;
const invalids = [false, true] as const;

// The page the Figma comparison drives (tests/text-area.figma.spec.ts): one TextArea per Figma
// variant (state × invalid), on paper with the Figma texts and its count of 500, each in a wrapper
// the spec can find. The spec puts the hover and focus ones in their state the way a person would;
// read-only and disabled are props. It runs the page in light and in dark, against Figma's two modes.
export default function Figma() {
  return (
    <div className="grid w-fit grid-cols-5 gap-12 bg-paper p-8">
      {invalids.flatMap((invalid) =>
        states.map((state) => (
          <div key={`${state}-${invalid}`} data-figma={`${state}-${invalid}`}>
            <TextArea
              label="what.happened"
              placeholder="In your own words."
              description="Where you were and what you did."
              errorMessage="Tell us what happened before you continue."
              maxLength={500}
              invalid={invalid}
              readOnly={state === "readonly"}
              disabled={state === "disabled"}
            />
          </div>
        )),
      )}
    </div>
  );
}
