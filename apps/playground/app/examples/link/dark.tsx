import { Link } from "@workers-comp/ui";

// Figma's "Link dark" frame (tests/link.figma.spec.ts): the eight variants in a column on the dark
// paper, in the export's order. Each label is a span, so the spec can measure the text on its own;
// each Link sits in a wrapper whose padding takes back the Link's negative margin, so it sits at
// the frame's padding as in Figma. The visited links point at a URL the spec has been to.
const variants = [
  { external: false, state: "default" },
  { external: false, state: "hover" },
  { external: false, state: "focus" },
  { external: false, state: "visited" },
  { external: true, state: "default" },
  { external: true, state: "hover" },
  { external: true, state: "focus" },
  { external: true, state: "visited" },
] as const;

export default function Dark() {
  return (
    <div
      data-theme="dark"
      data-figma-link-dark
      className="flex w-fit flex-col items-start gap-4 bg-paper p-4"
    >
      {variants.map(({ external, state }, i) => {
        let href = "/link/dark#unvisited";
        if (state === "visited") href = "/link/dark#visited";
        return (
          <div key={i} data-figma-link={`${external}-${state}`} className="p-0.5">
            <Link href={href} external={external}>
              <span>Link</span>
            </Link>
          </div>
        );
      })}
    </div>
  );
}
