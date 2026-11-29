import { Chip } from "@workers-comp/ui";

// The page the Figma comparison drives (tests/chip.figma.spec.ts): the 16 variants of the Chip
// with the Figma label, as rows of muted and current and columns of state, each in a block
// wrapper so it hugs its label, as in Figma. Each wrapper names its variant in data-figma-chip
// ("<tone>-<state>"), so the spec can pick the chip it measures; the spec reaches hover and focus
// the way a person does, so the page only renders `disabled`.
const tones = [
  { name: "plain", muted: false, current: false },
  { name: "current", muted: false, current: true },
  { name: "muted", muted: true, current: false },
  { name: "muted-current", muted: true, current: true },
];
const states = ["default", "hover", "focus", "disabled"];

export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-6 bg-paper p-8">
      {tones.map(({ name, muted, current }) => (
        <div key={name} className="flex items-start gap-12">
          {states.map((state) => (
            <div key={state} data-figma-chip={`${name}-${state}`}>
              <Chip href="#chip" muted={muted} current={current} disabled={state === "disabled"}>
                Mon
              </Chip>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
