import { Badge, type BadgeStatus } from "@workers-comp/ui";

const statuses: BadgeStatus[] = ["open", "pending", "on-hold", "denied", "closed"];

// The page the Figma comparison drives (tests/badge.figma.spec.ts): for each status a badge and a
// link badge, on paper with the Figma label, so each can be put in a Figma state and measured
// against figma/badge.json. Each badge sits in a block wrapper so it hugs its label, as in Figma.
export default function Figma() {
  return (
    <div className="grid w-fit grid-cols-2 gap-x-12 gap-y-4 bg-paper p-8">
      {statuses.flatMap((status) => [
        <div key={status}>
          <Badge status={status}>status</Badge>
        </div>,
        <div key={`${status}-link`}>
          <Badge href="#badge" status={status}>
            status
          </Badge>
        </div>,
      ])}
    </div>
  );
}
