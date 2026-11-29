import { Badge, type BadgeStatus } from "@workers-comp/ui";

const statuses: BadgeStatus[] = ["open", "pending", "on-hold", "denied", "closed"];

// The page the dark Figma comparison drives (tests/badge-dark.figma.spec.ts), which emulates
// prefers-color-scheme: dark. The five statuses in Figma's frame: a column with its padding, gap
// and paper fill. Each label is in a span, so the spec can measure it as text.
export default function FigmaDark() {
  return (
    <div data-figma-frame="badge-dark" className="flex w-fit flex-col items-start gap-4 bg-paper p-6">
      {statuses.map((status) => (
        <Badge key={status} status={status}>
          <span>status</span>
        </Badge>
      ))}
    </div>
  );
}
