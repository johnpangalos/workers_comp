import { Link } from "@workers-comp/ui";

// A realistic use: links inside a paragraph of serif prose. The Link's padding is taken back by its
// negative margin, so a link doesn't move the words around it or make its line taller.
export default function InProse() {
  return (
    <main className="mx-auto max-w-prose bg-paper p-8 font-serif text-lg text-ink">
      <p data-prose>
        Every claim starts with a report, and the report starts with the{" "}
        <Link href="/link/in-prose#incident">incident form</Link>. If the injury happened away from the site,
        read the{" "}
        <Link href="https://example.com/guidance" external>
          state guidance
        </Link>{" "}
        before you file, then come back and <Link href="/link/in-prose#file">file the claim</Link>.
      </p>
      <p className="mt-6">
        A link with no destination yet, <Link>Draft</Link>, and one that is switched off,{" "}
        <Link href="/link/in-prose#off" disabled>
          Off
        </Link>
        , stay out of the tab order.
      </p>
      <div className="mt-6 w-24 border border-ink-3">
        <Link href="/link/in-prose#narrow" external data-narrow>
          A very long label for a narrow column
        </Link>
      </div>
    </main>
  );
}
