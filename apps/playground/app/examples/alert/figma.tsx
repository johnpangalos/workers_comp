import { Alert, type AlertTone } from "@workers-comp/ui";

const tones: AlertTone[] = ["info", "success", "warning", "error"];

// The page the Figma comparison drives (tests/alert.figma.spec.ts): an alert per tone with the
// Figma text. Figma draws them 448px wide (container/md) and the Alert fills its container, so
// each sits in a w-md column.
export default function Figma() {
  return (
    <div className="flex w-fit flex-col gap-6 bg-white p-8">
      {tones.map((tone) => (
        <div key={tone} className="w-md">
          <Alert tone={tone} title="Alert title">
            A short message that says what happened.
          </Alert>
        </div>
      ))}
    </div>
  );
}
