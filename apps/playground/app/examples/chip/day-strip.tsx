import { Chip } from "@workers-comp/ui";

// A realistic use: a day strip that jumps to each section of a week of dinners. Days you're out
// are muted; the section you're in is marked current.
const days: [id: string, label: string, out: boolean][] = [
  ["reuse", "Reuse", false],
  ["prep", "Prep", false],
  ["sun", "Sun", false],
  ["mon", "Mon", false],
  ["tue", "Tue", true],
  ["wed", "Wed", false],
  ["thu", "Thu", true],
  ["fri", "Fri", false],
  ["sat", "Sat", false],
];
const current = "mon";

export default function DayStrip() {
  return (
    <div className="min-h-screen bg-wash">
      <nav aria-label="Jump to a day" className="sticky top-0 z-10 border-b border-rule bg-paper">
        <ul className="flex gap-2 overflow-x-auto px-4 py-3">
          {days.map(([id, label, out]) => (
            <li key={id} className="shrink-0">
              <Chip href={`#${id}`} muted={out} current={id === current}>
                {label}
              </Chip>
            </li>
          ))}
        </ul>
      </nav>
      <main className="mx-auto max-w-md space-y-10 px-4 pt-8 pb-24">
        {days.map(([id, label, out]) => (
          <section key={id} id={id} className="scroll-mt-20">
            <h2 className="text-lg font-semibold text-ink">{label}</h2>
            <p className="mt-2 text-sm text-ink-2">
              {out && "You're out this day."}
              {!out && "Dinner for the table."}
            </p>
          </section>
        ))}
      </main>
    </div>
  );
}
