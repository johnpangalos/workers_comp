import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { Badge, type BadgeStatus } from "./badge";

// These tests cover behaviour and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground).

const statuses: BadgeStatus[] = ["open", "pending", "on-hold", "denied", "closed"];

// The classes a default badge renders with: the Badge's own, with no className.
function ownClasses() {
  const { container, unmount } = render(<Badge>Own</Badge>);
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

// A router-style link: takes `to`, renders an anchor.
function RouterLink({ to, children, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a {...props} href={to}>
      {children}
    </a>
  );
}

describe("Badge", () => {
  it("renders a span with only its label, and nothing focusable", () => {
    const { container } = render(<Badge>Label</Badge>);
    const badge = container.firstElementChild!;
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveAttribute("data-status", "open");
    expect(badge).not.toHaveAttribute("tabindex");
    expect(badge).not.toHaveAttribute("role");
    expect(badge.children).toHaveLength(0);
    expect(badge).toHaveTextContent("Label");
  });

  it("defaults to status=open and carries only its own classes by default", () => {
    render(<Badge>Label</Badge>);
    expect(screen.getByText("Label")).toHaveAttribute("data-status", "open");
    expect(screen.getByText("Label")).toHaveClass("inline-flex");
    // No trace of the missing className: no empty, "undefined" or "false" entries.
    expect(screen.getByText("Label").getAttribute("class")).not.toMatch(
      /\bundefined\b|\bfalse\b|^\s|\s$|\s\s/,
    );
  });

  it.each(statuses)("status=%s sets data-status on the badge", (status) => {
    render(<Badge status={status}>Label</Badge>);
    expect(screen.getByText("Label")).toHaveAttribute("data-status", status);
  });

  it.each([
    ["open", ["bg-ink", "border-ink", "text-paper"]],
    ["pending", ["bg-paper", "border-brand", "text-brand"]],
    ["on-hold", ["bg-paper", "border-ink", "text-ink"]],
    ["denied", ["bg-paper", "border-error", "text-error"]],
    ["closed", ["bg-paper", "border-ink-3", "text-ink-3"]],
  ] as const)("status=%s selects its colours on data-status", (status, utilities) => {
    render(<Badge status={status}>Label</Badge>);
    for (const utility of utilities) {
      expect(screen.getByText("Label")).toHaveClass(`data-[status=${status}]:${utility}`);
    }
  });

  it("renders the swatch only for on-hold, before the label", () => {
    const { container } = render(<Badge status="on-hold">Label</Badge>);
    const badge = container.firstElementChild!;
    const swatch = badge.firstElementChild!;
    expect(swatch.tagName).toBe("SPAN");
    expect(swatch).toHaveAttribute("data-slot", "swatch");
    expect(swatch).toHaveAttribute("aria-hidden", "true");
    expect(swatch).toBeEmptyDOMElement();
    expect(badge.children).toHaveLength(1);
    expect(badge.lastChild!.textContent).toBe("Label");
  });

  it.each(statuses.filter((status) => status !== "on-hold"))(
    "status=%s renders no child but the label",
    (status) => {
      const { container } = render(<Badge status={status}>Label</Badge>);
      const badge = container.firstElementChild!;
      expect(badge.children).toHaveLength(0);
      expect(container.querySelector('[data-slot="swatch"]')).toBeNull();
      expect(badge.textContent).toBe("Label");
    },
  );

  it("uses theme utilities only, never arbitrary values", () => {
    const { container } = render(
      <Badge href="/recipes" status="on-hold">
        Label
      </Badge>,
    );
    const badge = container.firstElementChild!;
    const classes = [...badge.classList, ...badge.firstElementChild!.classList];
    expect(classes.length).toBeGreaterThan(0);
    // `data-[status=…]` selects on an attribute; an arbitrary value is `w-[137px]`, `text-[#…]`.
    expect(classes.filter((name) => /(?<!data)-\[/.test(name))).toEqual([]);
  });

  it("with href, renders an anchor reached by Tab and activated by Enter", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Badge href="/recipes" onClick={onClick}>
        Label
      </Badge>,
    );
    const link = screen.getByRole("link", { name: "Label" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/recipes");
    await user.tab();
    expect(link).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("a link is not activated by Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Badge href="/recipes" onClick={onClick}>
        Label
      </Badge>,
    );
    await user.tab();
    await user.keyboard(" ");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows the focus ring only for keyboard focus (data-focus-visible), not for a click", async () => {
    const user = userEvent.setup();
    render(<Badge href="/recipes">Label</Badge>);
    const link = screen.getByRole("link");
    await user.tab();
    expect(link).toHaveAttribute("data-focus-visible");
    await user.click(link);
    expect(link).not.toHaveAttribute("data-focus-visible");
  });

  it("as= renders through comp0's Link with the same classes and the router's props", () => {
    const own = ownClasses();
    render(
      <Badge as={RouterLink} to="/recipes" status="pending">
        Label
      </Badge>,
    );
    const link = screen.getByRole("link", { name: "Label" });
    expect(link).toHaveAttribute("href", "/recipes");
    expect(link).toHaveAttribute("data-status", "pending");
    expect(link.getAttribute("class")!.startsWith(own)).toBe(true);
  });

  it("disabled link has no href, is not tabbable, and does not fire onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Badge href="/recipes" disabled onClick={onClick}>
        Label
      </Badge>,
    );
    const link = screen.getByText("Label").closest("a")!;
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    expect(link).not.toHaveFocus();
    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("disabled on a plain badge leaves no stray attribute on the span", () => {
    render(<Badge disabled>Label</Badge>);
    expect(screen.getByText("Label")).not.toHaveAttribute("disabled");
  });

  it("appends className after its own classes", () => {
    const own = ownClasses();
    render(<Badge className="w-full">Label</Badge>);
    const badge = screen.getByText("Label");
    expect(badge.getAttribute("class")).toBe(`${own} w-full`);
  });

  // Hostile inputs

  it("an unknown status renders a span with no status styles and no swatch", () => {
    const { container } = render(<Badge status={"bogus" as never}>Label</Badge>);
    const badge = container.firstElementChild!;
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveAttribute("data-status", "bogus");
    expect(badge.children).toHaveLength(0);
    expect(badge).toHaveTextContent("Label");
  });

  it("status with href and disabled is a disabled link: no href, no focus, no click", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    const { container } = render(
      <Badge href="/recipes" status="denied" disabled onClick={onClick}>
        Label
      </Badge>,
    );
    const link = container.querySelector("a")!;
    expect(link).not.toHaveAttribute("href");
    await user.tab();
    expect(link).not.toHaveFocus();
    expect(link).not.toHaveAttribute("data-focus-visible");
    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("href='' still renders an anchor, still styled", () => {
    const own = ownClasses();
    const { container } = render(<Badge href="">Label</Badge>);
    const link = container.querySelector("a")!;
    expect(link).toHaveAttribute("href", "");
    expect(link.getAttribute("class")!.startsWith(own)).toBe(true);
    expect(link).toHaveAttribute("data-status", "open");
  });

  it("className='bg-red-500' is appended after the Badge's classes and ends the class attribute", () => {
    const own = ownClasses();
    const { container } = render(<Badge className="bg-red-500">Label</Badge>);
    const badge = container.firstElementChild!;
    expect(badge.getAttribute("class")!.endsWith("bg-red-500")).toBe(true);
    expect(badge.getAttribute("class")!.startsWith(own)).toBe(true);
  });

  it("the label does not wrap: the badge is whitespace-nowrap", () => {
    render(<Badge>A label that is much longer than a status word would be</Badge>);
    expect(screen.getByText(/A label/)).toHaveClass("whitespace-nowrap");
  });

  it("empty children render without crashing", () => {
    const { container } = render(<Badge />);
    expect(container.firstElementChild!.tagName).toBe("SPAN");
    expect(container.firstElementChild!.textContent).toBe("");
  });
});
