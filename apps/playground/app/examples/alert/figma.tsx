import { Alert, type AlertTone, type AlertVariant } from "@workers-comp/ui";

const tones: AlertTone[] = ["info", "success", "warning", "error"];
const variants: AlertVariant[] = ["inline", "banner"];

// The page the Figma comparison drives (tests/alert.figma.spec.ts and alert-dark.figma.spec.ts):
// each variant and tone with the Figma text, in Figma's order. Figma draws them 448px wide
// (container/md) and the Alert fills its container, so each sits in a w-md column.
export default function Figma() {
  return (
    <div className="flex w-fit flex-col gap-6 bg-paper p-8">
      {variants.flatMap((variant) =>
        tones.map((tone) => (
          <div key={`${variant}-${tone}`} className="w-md">
            <Alert variant={variant} tone={tone} title="Alert title">
              A short message that says what happened.
            </Alert>
          </div>
        )),
      )}
    </div>
  );
}
