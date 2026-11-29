import { Badge, type BadgeStatus } from "@workers-comp/ui";

const claims: [id: string, title: string, status: BadgeStatus, label: string][] = [
  ["WC-2041", "Lower back strain, lifting", "open", "open"],
  ["WC-2038", "Wrist fracture, forklift", "pending", "pending"],
  ["WC-2029", "Hearing loss, press floor", "on-hold", "on.hold"],
  ["WC-2017", "Late report of injury", "denied", "denied"],
  ["WC-1994", "Laceration, machine guard", "closed", "closed"],
];

// A realistic use: a list of claims, each with its status. A claim links to its row; the label is
// the status in the Footnote style's dot.case, as the badge's `children`.
export default function Claims() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-paper p-4 sm:p-12">
      <ul className="w-full max-w-xl divide-y divide-rule">
        {claims.map(([id, title, status, label]) => (
          <li key={id} className="flex items-center gap-4 py-3">
            <span className="w-20 shrink-0 font-mono text-xs text-ink-2">{id}</span>
            <span className="min-w-0 flex-1 text-sm text-ink">{title}</span>
            <Badge href={`#${id}`} status={status}>
              {label}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
