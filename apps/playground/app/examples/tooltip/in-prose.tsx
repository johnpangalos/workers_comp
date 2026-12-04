import { Tooltip } from "@workers-comp/ui";

// A realistic use: tooltips on the words of a paragraph, two of them, a long one that wraps inside
// its 256px, and one in a form, where its trigger doesn't submit.
export default function InProse() {
  return (
    <main className="mx-auto max-w-prose bg-paper p-8 pt-32 font-serif text-lg text-ink">
      <p>
        The word{" "}
        <Tooltip id="svelte" content="Svelte in Swedish means starving.">
          svelte
        </Tooltip>{" "}
        and the word{" "}
        <Tooltip id="fika" content="A break for coffee and something sweet.">
          fika
        </Tooltip>{" "}
        both come with a story. A longer note on{" "}
        <Tooltip
          id="long"
          content="Workers' compensation covers medical care and lost wages for an injury at work, whoever was at fault, and it is the employee's only claim against the employer."
        >
          coverage
        </Tooltip>
        , and an empty one on <Tooltip content="">nothing</Tooltip>.
      </p>
      <form className="mt-8" onSubmit={(event) => event.preventDefault()}>
        <p>
          Reported by{" "}
          <Tooltip id="form" content="The person who saw it happen.">
            witness
          </Tooltip>{" "}
          <button type="submit" className="border border-ink px-3 py-0.5 font-sans text-sm sm:px-2 sm:py-0">
            File
          </button>
        </p>
      </form>
    </main>
  );
}
