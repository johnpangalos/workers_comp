import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { Chip } from "./chip";

// These tests cover behaviour and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground).

// The classes a plain chip renders with: the Chip's own, with no className. They are the same
// whatever its tone, which is the data-tone attribute.
function ownClasses() {
  const { container, unmount } = render(<Chip href="#own">Own</Chip>);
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

describe("Chip", () => {
  it("renders an anchor with the label, href, its own classes and nothing but the label inside", () => {
    render(<Chip href="#mon">Mon</Chip>);
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip.tagName).toBe("A");
    expect(chip).toHaveAttribute("href", "#mon");
    expect(chip).toHaveTextContent("Mon");
    expect(chip).toHaveClass("inline-flex");
    // No trace of the missing className: no empty, "undefined" or "false" entries.
    expect(chip.getAttribute("class")).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
    expect(chip).not.toHaveAttribute("data-muted");
    expect(chip).not.toHaveAttribute("data-current");
    expect(chip).not.toHaveAttribute("aria-current");
    expect(chip).toHaveAttribute("data-tone", "default");
    // A pill: no underline, dots or other parts.
    expect(chip.children).toHaveLength(0);
  });

  it("carries the preflight reset, so the browser's link styles don't show through", () => {
    render(<Chip href="#mon">Mon</Chip>);
    expect(screen.getByRole("link", { name: "Mon" }).className).toMatch(/^\S*preflight\S* /);
  });

  it.each([
    ["the inline-flex row", "inline-flex"],
    ["the centred label", "items-center"],
    ["the 6px gap to the check", "gap-1.5"],
    ["the 1px border, always", "border"],
    ["the 12px horizontal padding less the border", "px-2.75"],
    ["the 4px vertical padding less the border", "py-0.75"],
    ["the serif label", "font-serif"],
    ["the label size", "text-base"],
    ["the regular weight", "font-normal"],
    ["no wrapping of the label", "whitespace-nowrap"],
    ["the focus outline's width", "data-focus-visible:outline-2"],
    ["the focus outline's offset", "data-focus-visible:outline-offset-3"],
    ["the focus outline's colour", "data-focus-visible:outline-brand"],
    ["the focus outline's dots", "data-focus-visible:outline-dotted"],
    ["the default fill", "data-[tone=default]:bg-paper"],
    ["the default border", "data-[tone=default]:border-ink"],
    ["the default label", "data-[tone=default]:text-ink"],
    ["the default hover fill", "data-[tone=default]:data-hovered:bg-wash"],
    ["the muted border", "data-[tone=muted]:border-rule"],
    ["the muted label", "data-[tone=muted]:text-ink-2"],
    ["the muted hover fill", "data-[tone=muted]:data-hovered:bg-wash"],
    ["the current fill", "data-[tone=current]:bg-brand"],
    ["the current border", "data-[tone=current]:border-brand"],
    ["the current label", "data-[tone=current]:text-on-brand"],
    ["the current hover fill", "data-[tone=current]:data-hovered:bg-brand-hi"],
    ["the current hover border", "data-[tone=current]:data-hovered:border-brand-hi"],
    ["the muted current fill", "data-[tone=muted-current]:bg-brand-wash"],
    ["the muted current border", "data-[tone=muted-current]:border-brand"],
    ["the muted current label", "data-[tone=muted-current]:text-brand"],
    ["the muted current hover fill", "data-[tone=muted-current]:data-hovered:bg-wash"],
    ["the disabled dashed border", "data-[tone=disabled]:border-dashed"],
    ["the disabled border colour", "data-[tone=disabled]:border-ink-3"],
    ["the disabled label", "data-[tone=disabled]:text-ink-3"],
    ["the disabled lack of a fill", "data-[tone=disabled]:bg-transparent"],
  ])("the rendered chip has %s", (_, expected) => {
    render(<Chip href="#mon">Mon</Chip>);
    expect(screen.getByRole("link", { name: "Mon" })).toHaveClass(expected);
  });

  it("is square, with no pill, gray or fuchsia classes, transition or pressed styles", () => {
    render(<Chip href="#mon">Mon</Chip>);
    const classes = screen.getByRole("link", { name: "Mon" }).className;
    expect(classes).not.toMatch(
      /rounded|gray|fuchsia|transition|duration|ease|pressed|ring-|font-sans|font-medium/,
    );
  });

  it("uses theme utilities only, never arbitrary values", () => {
    render(<Chip href="#mon">Mon</Chip>);
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip.classList.length).toBeGreaterThan(0);
    expect(arbitraryValues(chip)).toEqual([]);
  });

  it.each([
    ["default", {}, "default"],
    ["muted", { muted: true }, "muted"],
    ["current", { current: true }, "current"],
    ["muted and current", { muted: true, current: true }, "muted-current"],
    ["disabled", { disabled: true }, "disabled"],
    ["disabled and muted", { disabled: true, muted: true }, "disabled"],
    ["disabled and current", { disabled: true, current: true }, "disabled"],
    ["disabled, muted and current", { disabled: true, muted: true, current: true }, "disabled"],
  ])("the tone of a %s chip is on data-tone", (_, props, tone) => {
    render(
      <Chip href="#mon" {...props}>
        Mon
      </Chip>,
    );
    expect(screen.getByRole("link", { name: "Mon" })).toHaveAttribute("data-tone", tone);
  });

  it("is reached by Tab, followed by Enter, and shows a focus ring only for keyboard focus", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Chip href="#mon" onClick={onClick}>
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    await user.tab();
    expect(chip).toHaveFocus();
    expect(chip).toHaveAttribute("data-focus-visible");
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.click(chip);
    expect(chip).not.toHaveAttribute("data-focus-visible");
  });

  it("muted sets the data-muted presence attribute", () => {
    render(
      <Chip href="#tue" muted>
        Tue
      </Chip>,
    );
    expect(screen.getByRole("link", { name: "Tue" })).toHaveAttribute("data-muted", "");
  });

  it("muted is not passed to the DOM as a prop", () => {
    render(
      <Chip href="#tue" muted>
        Tue
      </Chip>,
    );
    expect(screen.getByRole("link", { name: "Tue" })).not.toHaveAttribute("muted");
  });

  it('current sets data-current and aria-current="true"', () => {
    render(
      <Chip href="#mon" current>
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip).toHaveAttribute("data-current", "");
    expect(chip).toHaveAttribute("aria-current", "true");
    expect(chip).not.toHaveAttribute("current");
  });

  it("a consumer's aria-current wins over the one current sets", () => {
    render(
      <Chip href="#mon" current aria-current="location">
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip).toHaveAttribute("aria-current", "location");
    expect(chip).toHaveAttribute("data-current", "");
  });

  it("className is appended as is, after the Chip's classes", () => {
    const own = ownClasses();
    render(<Chip className="w-full">Mon</Chip>);
    expect(screen.getByText("Mon").getAttribute("class")).toBe(`${own} w-full`);
  });

  it("as= renders through comp0's Link with the router's props and the same classes", () => {
    const own = ownClasses();
    render(
      <Chip as={RouterLink} to="/sun" aria-current="location">
        Sun
      </Chip>,
    );
    const link = screen.getByRole("link", { name: "Sun" });
    expect(link).toHaveAttribute("href", "/sun");
    expect(link).toHaveAttribute("class", own);
  });

  it("passes aria-current through to the anchor", () => {
    render(
      <Chip href="#prep" aria-current="location">
        Prep
      </Chip>,
    );
    expect(screen.getByRole("link", { name: "Prep" })).toHaveAttribute("aria-current", "location");
  });

  it("disabled link has no href, is not tabbable, and does not fire onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Chip href="#mon" disabled onClick={onClick}>
        Mon
      </Chip>,
    );
    const chip = screen.getByText("Mon").closest("a")!;
    expect(chip).not.toHaveAttribute("href");
    expect(chip).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    expect(chip).not.toHaveFocus();
    await user.click(chip);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses theme utilities only, never arbitrary values, in every tone", () => {
    render(
      <>
        <Chip href="#mon">Mon</Chip>
        <Chip href="#tue" muted>
          Tue
        </Chip>
        <Chip href="#wed" current>
          Wed
        </Chip>
        <Chip href="#thu" muted current>
          Thu
        </Chip>
      </>,
    );
    for (const chip of screen.getAllByRole("link")) expect(arbitraryValues(chip)).toEqual([]);
  });

  it("has no pressed state: nothing sets data-pressed", async () => {
    const user = userEvent.setup();
    render(<Chip href="#mon">Mon</Chip>);
    const chip = screen.getByRole("link", { name: "Mon" });
    await user.pointer({ keys: "[MouseLeft>]", target: chip });
    expect(chip).not.toHaveAttribute("data-pressed");
    await user.pointer({ keys: "[/MouseLeft]", target: chip });
    await user.tab();
    await user.keyboard("[Enter>]");
    expect(chip).not.toHaveAttribute("data-pressed");
    await user.keyboard("[/Enter]");
  });

  it("Space on a focused chip does nothing: a link activates on Enter only", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Chip href="#mon" onClick={onClick}>
        Mon
      </Chip>,
    );
    await user.tab();
    await user.keyboard(" ");
    expect(onClick).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("the user's onKeyDown and onClick still fire", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn<() => void>();
    const onClick = vi.fn<() => void>();
    render(
      <Chip href="#mon" onKeyDown={onKeyDown} onClick={onClick}>
        Mon
      </Chip>,
    );
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("a click leaves no keyboard focus ring", async () => {
    const user = userEvent.setup();
    render(<Chip href="#mon">Mon</Chip>);
    const chip = screen.getByRole("link", { name: "Mon" });
    await user.click(chip);
    expect(chip).not.toHaveAttribute("data-focus-visible");
  });

  it("a check renders before the label only when current", () => {
    const { container, rerender } = render(<Chip href="#mon">Mon</Chip>);
    expect(container.querySelector("svg")).toBeNull();
    rerender(
      <Chip href="#mon" current>
        Mon
      </Chip>,
    );
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 12 12");
    expect(svg).toHaveClass("size-3", "shrink-0", "fill-none", "stroke-current", "stroke-2");
    expect(svg.querySelector("path")).toHaveAttribute("d", "M2 6.5 5 9.5 10 2.5");
    expect(svg.querySelector("path")).toHaveAttribute("stroke-linecap", "square");
    expect(container.querySelector("a")!.firstElementChild).toBe(svg);
    expect(screen.getByRole("link", { name: "Mon" })).toBeInTheDocument();
  });

  it.each([
    ["muted", { muted: true }],
    ["default", {}],
  ])("a %s chip that isn't current has no check", (_, props) => {
    const { container } = render(
      <Chip href="#mon" {...props}>
        Mon
      </Chip>,
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("disabled wins over current and muted, and a disabled current chip keeps its check", () => {
    const { container } = render(
      <Chip href="#mon" disabled current muted>
        Mon
      </Chip>,
    );
    const chip = container.querySelector("a")!;
    expect(chip).toHaveAttribute("data-tone", "disabled");
    expect(chip).toHaveAttribute("data-current", "");
    expect(chip).toHaveAttribute("data-muted", "");
    expect(chip.querySelector("svg")).not.toBeNull();
    expect(chip).not.toHaveAttribute("href");
  });

  // Hostile inputs

  it('muted={false} renders no data-muted attribute at all, not data-muted="false"', () => {
    render(
      <Chip href="#mon" muted={false}>
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip.hasAttribute("data-muted")).toBe(false);
    // The class names the selector `data-muted:`; the attribute itself must be absent.
    expect(chip.outerHTML).not.toMatch(/\sdata-muted[\s=>]/);
  });

  it("current={false} renders no data-current and no aria-current at all", () => {
    render(
      <Chip href="#mon" current={false}>
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip.hasAttribute("data-current")).toBe(false);
    expect(chip.hasAttribute("aria-current")).toBe(false);
    expect(chip.outerHTML).not.toMatch(/\sdata-current[\s=>]/);
    expect(chip.outerHTML).not.toMatch(/\saria-current[\s=>]/);
  });

  it("className ends the class attribute, after the Chip's own classes", () => {
    const own = ownClasses();
    render(
      <Chip href="#mon" className="text-red-500">
        Mon
      </Chip>,
    );
    const chip = screen.getByRole("link", { name: "Mon" });
    expect(chip.getAttribute("class")).toBe(`${own} text-red-500`);
  });

  it("with no href and no as, renders an anchor without crashing and without an href", () => {
    const own = ownClasses();
    const { container } = render(<Chip>Mon</Chip>);
    const chip = container.querySelector("a")!;
    expect(chip).toHaveTextContent("Mon");
    expect(chip).not.toHaveAttribute("href");
    expect(chip).toHaveAttribute("class", own);
  });

  it("a consumer's onClick on a disabled chip never fires, by mouse or keyboard", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Chip href="#mon" disabled current muted onClick={onClick}>
        Mon
      </Chip>,
    );
    const chip = screen.getByText("Mon").closest("a")!;
    await user.click(chip);
    // Out of the tab order, so focus it directly: the keys reach the chip itself.
    chip.focus();
    expect(chip).toHaveFocus();
    await user.keyboard("{Enter} ");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("a consumer's onKeyDown on a disabled chip never fires, and does on an enabled one", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn<() => void>();
    const { rerender } = render(
      <Chip href="#mon" disabled onKeyDown={onKeyDown}>
        Mon
      </Chip>,
    );
    const chip = screen.getByText("Mon").closest("a")!;
    chip.focus();
    await user.keyboard("{Enter}");
    expect(onKeyDown).not.toHaveBeenCalled();
    rerender(
      <Chip href="#mon" onKeyDown={onKeyDown}>
        Mon
      </Chip>,
    );
    screen.getByText("Mon").closest("a")!.focus();
    await user.keyboard("{Enter}");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("className can override the border and the corners", () => {
    render(
      <Chip href="#mon" className="rounded-full border-0">
        Mon
      </Chip>,
    );
    const classes = screen.getByRole("link", { name: "Mon" }).getAttribute("class")!;
    expect(classes.endsWith(" rounded-full border-0")).toBe(true);
  });

  it("a long label stays on one line", () => {
    render(<Chip href="#thu">Thursday leftovers</Chip>);
    expect(screen.getByRole("link", { name: "Thursday leftovers" })).toHaveClass("whitespace-nowrap");
  });

  it("empty children render without crashing", () => {
    const own = ownClasses();
    const { container } = render(<Chip href="#mon" />);
    const chip = container.querySelector("a")!;
    expect(chip).toHaveAttribute("class", own);
    expect(chip).toHaveAttribute("data-tone", "default");
  });
});
