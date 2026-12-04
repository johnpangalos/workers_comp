import { Badge, type BadgeStatus } from "@workers-comp/ui";

const statuses: BadgeStatus[] = ["open", "pending", "on-hold", "denied", "closed"];

// The Figma component set, as a page: every status as a badge and as a link. Tab through the links
// to see the keyboard focus ring; compare with figma/badge.json.
export default function Variants() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-paper p-4 sm:p-12">
      <table className="text-sm">
        <thead>
          <tr className="text-left text-xs font-semibold text-ink-3">
            <th className="pr-6 pb-4 sm:pr-10">status</th>
            <th className="pr-6 pb-4 sm:pr-10">badge</th>
            <th className="pb-4">link</th>
          </tr>
        </thead>
        <tbody>
          {statuses.map((status) => (
            <tr key={status}>
              <th className="py-2 pr-6 text-left font-normal text-ink-3 sm:pr-10">{status}</th>
              <td className="py-2 pr-6 sm:pr-10">
                <Badge status={status}>Status</Badge>
              </td>
              <td className="py-2">
                <Badge href="#status" status={status}>
                  Status
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
