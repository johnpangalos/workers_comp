import { TextField } from "@workers-comp/ui";

const states = ["default", "hover", "focus", "readonly", "disabled"] as const;

// The page the Figma comparison drives (tests/text-field.figma.spec.ts): a TextField per variant of
// the Figma component set, on paper with the Figma text, each in a wrapper the spec can find
// ("hover-true" is state=hover, invalid=true). The spec puts each one in its state the way a person
// would: hovering, tabbing to it; read-only and disabled are props. The invalid and read-only ones
// hold the value, as in Figma; the others show the placeholder. The spec runs it in light and in
// dark (the system's colour scheme), against Figma's two modes.
export default function Figma() {
  return (
    <div className="grid w-fit grid-cols-5 gap-12 bg-paper p-8">
      {(["false", "true"] as const).flatMap((invalid) =>
        states.map((state) => {
          let value: string | undefined;
          if (invalid === "true" || state === "readonly") value = "WC-2026-0412";
          return (
            <div key={`${state}-${invalid}`} data-figma-field={`${state}-${invalid}`}>
              <TextField
                label="claim.number"
                name={`claim-${state}-${invalid}`}
                placeholder="WC-2026-0000"
                defaultValue={value}
                description="WC, the year, then four digits."
                errorMessage="Enter a claim number like WC-2026-0412."
                invalid={invalid === "true"}
                readOnly={state === "readonly"}
                disabled={state === "disabled"}
              />
            </div>
          );
        }),
      )}
    </div>
  );
}
