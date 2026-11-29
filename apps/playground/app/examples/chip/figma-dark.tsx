import { Chip } from "@workers-comp/ui";

// The page the dark Figma comparison drives (tests/chip-dark.figma.spec.ts): frame "Chip / dark",
// the 16 variants in Theme mode Dark as one row (gap 24, padding 24), in the export's order. The
// wrapper's data-theme="dark" forces the dark theme, and bg-paper is its fill. The chips sit
// straight in the row, as Figma's instances do, each label in a span so the text node of the export has an element.
const chips = [
  { muted: false, current: false, state: "default" },
  { muted: false, current: false, state: "hover" },
  { muted: false, current: false, state: "focus" },
  { muted: false, current: true, state: "default" },
  { muted: false, current: true, state: "hover" },
  { muted: false, current: true, state: "focus" },
  { muted: true, current: false, state: "default" },
  { muted: true, current: false, state: "hover" },
  { muted: true, current: false, state: "focus" },
  { muted: true, current: true, state: "default" },
  { muted: true, current: true, state: "hover" },
  { muted: true, current: true, state: "focus" },
  { muted: false, current: false, state: "disabled" },
  { muted: false, current: true, state: "disabled" },
  { muted: true, current: false, state: "disabled" },
  { muted: true, current: true, state: "disabled" },
];

export default function FigmaDark() {
  return (
    <div data-figma-dark data-theme="dark" className="flex w-fit gap-6 bg-paper p-6">
      {chips.map(({ muted, current, state }) => (
        <Chip
          key={`${muted}-${current}-${state}`}
          href="#chip"
          muted={muted}
          current={current}
          disabled={state === "disabled"}
        >
          <span>Mon</span>
        </Chip>
      ))}
    </div>
  );
}
