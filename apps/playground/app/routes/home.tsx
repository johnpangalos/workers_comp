import { Link } from "react-router";

// The same files routes.ts turns into pages, grouped by folder for the index.
const files = Object.keys(import.meta.glob("../examples/**/*.tsx"));
const groups = Map.groupBy(
  files.map((file) => file.replace("../examples/", "").replace(/\.tsx$/, "")),
  (path) => path.split("/")[0]!,
);

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24 text-ink">
      <h1 className="text-2xl font-semibold">Workers Comp playground</h1>
      <p className="mt-2 text-sm text-ink-3">
        Each page is a plain example built from <code className="font-mono text-ink-2">@workers-comp/ui</code>
        . Open one, then click, tab and press keys; the keys you press show up in the corner.
      </p>
      {[...groups].map(([component, paths]) => (
        <section key={component} className="mt-10">
          <h2 className="text-sm font-semibold tracking-wide text-ink-3 uppercase">{component}</h2>
          <ul className="mt-2 -mb-1">
            {paths.map((path) => (
              <li key={path}>
                <Link to={`/${path}`} className="inline-block py-1 text-brand hover:underline">
                  {path.split("/").slice(1).join(" / ").replaceAll("-", " ")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
