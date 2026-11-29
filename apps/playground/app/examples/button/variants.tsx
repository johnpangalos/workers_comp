import { Button } from "@workers-comp/ui";

const variants = ["filled", "outlined", "text", "destructive"] as const;

// The Figma component set, as a page: every variant, enabled and disabled. Hover, hold and Tab
// through them to compare with Figma; hold one to see the press shape breathe.
export default function Variants() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-paper p-4 sm:p-12">
      <table className="font-serif text-base text-ink">
        <thead>
          <tr className="text-left text-sm text-ink-3">
            <th className="pr-6 pb-4 sm:pr-10">variant</th>
            <th className="pr-6 pb-4 sm:pr-10">enabled</th>
            <th className="pb-4">disabled</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => (
            <tr key={variant}>
              <th className="py-2 pr-6 text-left font-normal text-ink-3 sm:pr-10">{variant}</th>
              <td className="py-2 pr-6 sm:pr-10">
                <Button variant={variant}>Button</Button>
              </td>
              <td className="py-2">
                <Button variant={variant} disabled>
                  Button
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
