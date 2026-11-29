import { Link } from "@workers-comp/ui";

// The page the Figma comparison drives (tests/link.figma.spec.ts): the four states of the Link,
// without and with the external arrow, on paper with the Figma label. Each is in a wrapper that
// names it in data-figma-link, so the spec can pick the link it measures; the wrapper's padding
// takes back the Link's negative margin, so each hugs its box as in Figma. The visited links point
// at a URL the spec has been to, the others at one it hasn't.
export default function Figma() {
  return (
    <div className="grid w-fit grid-cols-4 items-start gap-6 bg-paper p-8">
      {([false, true] as const).flatMap((external) =>
        (["default", "hover", "focus", "visited"] as const).map((state) => {
          let href = "/link/figma#unvisited";
          if (state === "visited") href = "/link/figma#visited";
          return (
            <div key={`${external}-${state}`} data-figma-link={`${external}-${state}`} className="p-0.5">
              <Link href={href} external={external}>
                Link
              </Link>
            </div>
          );
        }),
      )}
    </div>
  );
}
