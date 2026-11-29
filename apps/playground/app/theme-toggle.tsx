import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";

export type ThemeChoice = "system" | "light" | "dark";

const storageKey = "playground-theme";
const choices: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/**
 * The Figma measurement pages: each renders Figma's frames in the mode its spec sets (the system's
 * colour scheme, or `data-theme` on its own wrapper), so they get no toggle and the page's choice
 * never reaches them. `themeScript` runs this same function.
 */
export function isFigmaPage(pathname: string) {
  const last = pathname.split("/").pop() ?? "";
  return last.startsWith("figma") || pathname === "/link/dark" || pathname === "/tooltip/dark";
}

/**
 * Runs in <head> before the first paint, so a stored choice doesn't flash the other mode first:
 * on an example page, it marks <html> as following the toggle (`data-playground`) and puts the
 * stored mode on it (`data-theme`). "System" leaves `data-theme` off, so the theme follows the
 * system, as theme.css does by default.
 */
export const themeScript = `(() => {
  const isFigmaPage = ${isFigmaPage.toString()};
  if (isFigmaPage(location.pathname)) return;
  const root = document.documentElement;
  root.dataset.playground = "";
  try {
    const choice = localStorage.getItem(${JSON.stringify(storageKey)});
    if (choice === "light" || choice === "dark") root.dataset.theme = choice;
  } catch {}
})();`;

const changed = "playground-theme-change";

// The last choice made on this page, for when storage is blocked and can't hold it.
let unstored: ThemeChoice = "system";

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage can be blocked (a private window): then the choice lasts as long as the page.
    return unstored;
  }
  return "system";
}

// The choice lives in localStorage, an external store: a change from this tab or another one
// re-renders the toggle.
function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changed, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function choose(next: ThemeChoice) {
  unstored = next;
  try {
    if (next === "system") localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, next);
  } catch {
    // Not remembered: readChoice falls back to `unstored`.
  }
  window.dispatchEvent(new Event(changed));
}

function apply(choice: ThemeChoice, example: boolean) {
  const root = document.documentElement;
  if (!example) {
    delete root.dataset.playground;
    delete root.dataset.theme;
    return;
  }
  root.dataset.playground = "";
  if (choice === "system") delete root.dataset.theme;
  else root.dataset.theme = choice;
}

/**
 * Light, dark, or the system's mode, for every example page (not the Figma pages), remembered
 * across pages and visits. It sets `data-theme` on <html>, which theme.css reads, so the
 * components and the pages' theme colours (`bg-paper`, `text-ink`) follow it. Native radios, so
 * Tab reaches the group and the arrow keys move the choice.
 */
export function ThemeToggle() {
  const { pathname } = useLocation();
  const example = !isFigmaPage(pathname);
  const choice = useSyncExternalStore(subscribe, readChoice, () => "system" as const);

  useEffect(() => apply(choice, example), [choice, example]);

  if (!example) return null;

  return (
    <fieldset className="fixed bottom-4 left-4 z-20 flex rounded-md border border-rule bg-paper p-0.5 font-sans text-xs shadow-md">
      <legend className="sr-only">Colour mode</legend>
      {choices.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-7 cursor-pointer items-center rounded-sm px-2.5 text-ink-2 hover:text-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-brand"
        >
          <input
            type="radio"
            name="playground-theme"
            value={value}
            checked={choice === value}
            onChange={() => choose(value)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
