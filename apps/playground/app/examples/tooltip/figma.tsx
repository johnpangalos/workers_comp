import { Tooltip } from "@workers-comp/ui";

// The page the Figma comparison drives (tests/tooltip.figma.spec.ts): the open tip with its
// trigger, and two more triggers of the TooltipTrigger component (default and focus), on paper with
// the Figma text. Each wrapper names its part in data-figma-tooltip, so the spec can pick it. The
// tip is a popover in the top layer, so it is found by its role.
const content = "Svelte in Swedish means starving.";

export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-16 bg-paper pt-24 pr-8 pb-8 pl-32">
      <div data-figma-tooltip="open">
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
