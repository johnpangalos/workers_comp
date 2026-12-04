import { Tooltip } from "@workers-comp/ui";

// Figma's "Tooltip dark" frame (tests/tooltip.figma.spec.ts): the open tip, a trigger and a
// focused trigger in a column on the dark paper. The tip is a popover in the top layer, above its
// own trigger, so it takes no room in the column: the first wrapper is the room the open tip takes
// in Figma's column (204 by 41), and the tip is drawn over it. Each wrapper names its part in
// data-figma-tooltip. The tip's text is in a span, so the spec can measure it on its own.
const content = <span className="block">Svelte in Swedish means starving.</span>;

export default function Dark() {
  return (
    <div data-theme="dark" className="flex w-fit flex-col items-start gap-4 bg-paper p-4">
      <div data-figma-tooltip="open" className="h-10.25 w-51">
        <Tooltip content={content}>Svelte</Tooltip>
      </div>
      <div data-figma-tooltip="default">
        <Tooltip content={content}>Svelte</Tooltip>
      </div>
      <div data-figma-tooltip="focus">
        <Tooltip content={content}>Svelte</Tooltip>
      </div>
    </div>
  );
}
