import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { Link } from "./link";

// These tests cover behaviour and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground).

// The classes a plain link renders with: the Link's own, with no className.
function ownClasses() {
  const { container, unmount } = render(<Link href="#own">Own</Link>);
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

// An arbitrary value is `w-[137px]` or `text-[#…]`; a data attribute selector is `data-[…]`.
const arbitraryValues = (element: Element) =>
  [...element.classList].filter((name) => /(?<!data)-\[/.test(name));

// A router-style link: takes `to`, renders an anchor.
function RouterLink({ to, children, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a {...props} href={to}>
      {children}
    </a>
  );
}

describe("Link", () => {
  it("renders an anchor with the label, href and its own classes, and nothing but the label inside", () => {
    render(<Link href="/claims">Claims</Link>);
    const link = screen.getByRole("link", { name: "Claims" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/claims");
    expect(link).toHaveTextContent("Claims");
    expect(link.children).toHaveLength(0);
    expect(link).not.toHaveAttribute("data-external");
    // No trace of the missing className: no empty, "undefined" or "false" entries.
    expect(link.getAttribute("class")).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
  });

  it("carries the preflight reset, first", () => {
    render(<Link href="#a">A</Link>);
    expect(screen.getByRole("link").className).toMatch(/^\S*preflight\S* /);
  });

  it.each([
    ["the inline flex row", "inline-flex"],
    ["the centre alignment", "items-center"],
    ["the 4px gap", "gap-1"],
    ["the 2px padding", "p-0.5"],
    ["the margin that takes the padding back", "-m-0.5"],
    ["the serif face", "font-serif"],
    ["the 18px label", "text-lg"],
    ["the normal weight", "font-normal"],
    ["the link colour", "text-link"],
    ["the transition of colours", "transition-colors"],
    ["the 200ms", "duration-200"],
    ["the curve", "ease-in-out"],
    ["no transition for reduced motion", "motion-reduce:transition-none"],
    ["the always-on underline", "underline"],
    ["its transparent colour", "decoration-transparent"],
    ["its 1px thickness", "decoration-1"],
    ["its 4px offset", "underline-offset-4"],
    ["the visited underline colour", "visited:decoration-link"],
    ["the visited label colour", "visited:not-data-hovered:text-ink-2"],
    ["the hover fill", "data-hovered:bg-link"],
    ["the hover label", "data-hovered:text-on-link"],
    ["no outline until keyboard focus", "outline-none"],
    ["the focus ring width", "data-focus-visible:outline-2"],
    ["the focus ring offset", "data-focus-visible:outline-offset-3"],
    ["the focus ring style", "data-focus-visible:outline-dotted"],
    ["the focus ring colour", "data-focus-visible:outline-brand"],
  ])("the rendered link has %s", (_, expected) => {
    render(<Link href="#a">A</Link>);
    expect(screen.getByRole("link")).toHaveClass(expected);
  });

  it("is square, with no radius", () => {
    render(<Link href="#a">A</Link>);
    expect(screen.getByRole("link").className).not.toMatch(/rounded/);
  });

  it("uses theme utilities only, never arbitrary values", () => {
    render(
      <>
        <Link href="#a">A</Link>
        <Link href="#b" external>
          B
        </Link>
      </>,
    );
    for (const element of document.querySelectorAll("a, a span")) {
      expect(arbitraryValues(element)).toEqual([]);
    }
  });

  it("external adds an aria-hidden mono arrow after the label, and data-external", () => {
    render(
      <Link href="https://example.com" external>
        Guidance
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Guidance" });
    expect(link).toHaveAttribute("data-external", "");
    const arrow = link.querySelector("span")!;
    expect(arrow).toHaveTextContent("↗");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
    expect(arrow).toHaveClass("font-mono", "text-sm", "font-normal");
    // After the label, and out of the accessible name.
    expect(link.lastElementChild).toBe(arrow);
    expect(link).toHaveAccessibleName("Guidance");
  });

  it("external={false} renders no arrow and no data-external attribute", () => {
    const { container } = render(
      <Link href="#a" external={false}>
        A
      </Link>,
    );
    expect(container.querySelector("span")).toBeNull();
    expect(container.querySelector("a")!.hasAttribute("data-external")).toBe(false);
  });

  it("external is not passed to the DOM as a prop", () => {
    render(
      <Link href="#a" external>
        A
      </Link>,
    );
    expect(screen.getByRole("link")).not.toHaveAttribute("external");
  });

  it("className is appended as is, after the Link's classes", () => {
    const own = ownClasses();
    render(
      <Link href="#a" className="text-red-500">
        A
      </Link>,
    );
    expect(screen.getByRole("link").getAttribute("class")).toBe(`${own} text-red-500`);
  });

  it("as= renders through comp0's Link with the router's props and the same classes", () => {
    const own = ownClasses();
    render(
      <Link as={RouterLink} to="/sun">
        Sun
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Sun" });
    expect(link).toHaveAttribute("href", "/sun");
    expect(link).toHaveAttribute("class", own);
  });

  it("is reached by Tab, followed by Enter, and shows a focus ring only for keyboard focus", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Link href="#a" onClick={onClick}>
        A
      </Link>,
    );
    const link = screen.getByRole("link");
    await user.tab();
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute("data-focus-visible");
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.click(link);
    expect(link).not.toHaveAttribute("data-focus-visible");
  });

  it("Space doesn't activate a link, as with native links", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Link href="#a" onClick={onClick}>
        A
      </Link>,
    );
    await user.tab();
    await user.keyboard(" ");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("hovering sets data-hovered until the pointer leaves", async () => {
    const user = userEvent.setup();
    render(<Link href="#a">A</Link>);
    const link = screen.getByRole("link");
    expect(link).not.toHaveAttribute("data-hovered");
    await user.hover(link);
    expect(link).toHaveAttribute("data-hovered", "");
    await user.unhover(link);
    expect(link).not.toHaveAttribute("data-hovered");
  });

  it("disabled link has no href, is not tabbable, and does not fire onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Link href="#a" disabled onClick={onClick}>
        A
      </Link>,
    );
    const link = screen.getByText("A").closest("a")!;
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    expect(link).not.toHaveFocus();
    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  // Hostile inputs

  it("with no href and no as, renders an anchor without crashing, not in the tab order", async () => {
    const user = userEvent.setup();
    const own = ownClasses();
    const { container } = render(<Link>Draft</Link>);
    const link = container.querySelector("a")!;
    expect(link).toHaveTextContent("Draft");
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("class", own);
    await user.tab();
    expect(link).not.toHaveFocus();
  });

  it("empty children render without crashing", () => {
    const own = ownClasses();
    const { container } = render(<Link href="#a" />);
    expect(container.querySelector("a")).toHaveAttribute("class", own);
  });

  it("an external link with a long label keeps the label and the arrow in the one anchor", () => {
    const label = "A very long label for a narrow column of the claims form";
    render(
      <Link href="#a" external>
        {label}
      </Link>,
    );
    const link = screen.getByRole("link", { name: label });
    expect(link.querySelectorAll("a")).toHaveLength(0);
    expect(link.lastElementChild).toHaveTextContent("↗");
    // Nothing stops the label wrapping inside its container.
    expect(link.className).not.toMatch(/whitespace-nowrap/);
  });
});
