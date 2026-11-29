import { render, screen } from "@testing-library/react";
import { type ElementType, createElement } from "react";
import { describe, expect, it } from "vitest";
import {
  Card,
  CardCode,
  CardContent,
  CardDate,
  CardDescription,
  CardDetail,
  CardDetails,
  CardFooter,
  CardHeader,
  CardMeta,
  CardTitle,
} from "./card";

// These tests cover structure and the classes each part renders with. What they look like is
// checked in a real browser (the playground's Figma comparison).

// [name, part, element, data-slot, extra props the part needs]
const parts: [string, ElementType, string, string, Record<string, unknown>?][] = [
  ["Card", Card, "DIV", "card"],
  ["CardHeader", CardHeader, "DIV", "card-header"],
  ["CardMeta", CardMeta, "DIV", "card-meta"],
  ["CardCode", CardCode, "SPAN", "card-code"],
  ["CardTitle", CardTitle, "H3", "card-title"],
  ["CardDate", CardDate, "TIME", "card-date"],
  ["CardDescription", CardDescription, "P", "card-description"],
  ["CardContent", CardContent, "DIV", "card-content"],
  ["CardDetails", CardDetails, "DL", "card-details"],
  ["CardDetail", CardDetail, "DIV", "card-detail", { term: "adjuster" }],
  ["CardFooter", CardFooter, "DIV", "card-footer"],
];

// Renders a part with its extra props and any given props, its children set to "Text".
function renderPart(
  Part: ElementType,
  extra: Record<string, unknown> = {},
  props: Record<string, unknown> = {},
) {
  return render(createElement(Part, { ...extra, ...props }, "Text"));
}

// The classes a part renders with on its own: its own, with no className.
function ownClasses(Part: ElementType, extra: Record<string, unknown> = {}) {
  const { container, unmount } = renderPart(Part, extra);
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

function FullCard({ selected }: { selected?: boolean }) {
  return (
    <Card selected={selected}>
      <CardHeader>
        <CardMeta>
          <span>open</span>
          <CardCode>WC-2026-0412</CardCode>
        </CardMeta>
        <CardTitle>lower.back.strain</CardTitle>
        <CardDate dateTime="2026-10-14">October 14, 2026</CardDate>
        <CardDescription>Lifting a box off the bottom shelf.</CardDescription>
      </CardHeader>
      <CardDetails>
        <CardDetail term="adjuster">R. Okafor</CardDetail>
        <CardDetail term="employer">Northgate Print Supply</CardDetail>
      </CardDetails>
      <CardContent>Seen at Northgate Urgent Care the same day.</CardContent>
      <CardFooter>
        <button type="button">Go to claim</button>
      </CardFooter>
    </Card>
  );
}

describe("Card", () => {
  it.each(parts)("%s renders a %s marked data-slot=%s", (_name, Part, tag, slot, extra) => {
    const { container } = renderPart(Part, extra, {});
    const element = container.firstElementChild!;
    expect(element.tagName).toBe(tag);
    expect(element).toHaveAttribute("data-slot", slot);
    expect(element).toHaveTextContent("Text");
  });

  it("nests the parts as Figma does, with the header, details, content and footer in the body", () => {
    render(<FullCard />);
    const card = screen
      .getByRole("heading", { level: 3, name: "lower.back.strain" })
      .closest('[data-slot="card"]')!;
    expect([...card.children].map((child) => child.getAttribute("data-slot"))).toEqual(["card-body"]);
    const body = card.querySelector('[data-slot="card-body"]')!;
    expect([...body.children].map((child) => child.getAttribute("data-slot"))).toEqual([
      "card-header",
      "card-details",
      "card-content",
      "card-footer",
    ]);
    const header = body.querySelector('[data-slot="card-header"]')!;
    expect([...header.children].map((child) => child.getAttribute("data-slot"))).toEqual([
      "card-meta",
      "card-title",
      "card-date",
      "card-description",
    ]);
  });

  it("is Figma's box: a 2px ink top, serif, paper, no radius or shadow, filling its container", () => {
    const { container } = renderPart(Card);
    const root = container.firstElementChild!;
    expect(root.getAttribute("class")).toMatch(/preflight/);
    expect(root).toHaveClass(
      "flex",
      "w-full",
      "flex-col",
      "border-t-2",
      "border-ink",
      "bg-paper",
      "font-serif",
    );
    expect(root.getAttribute("class")).not.toMatch(/rounded|shadow/);
    expect(root.getAttribute("class")!.split(" ")).not.toContain("border");
  });

  it("draws its selected edge in brand, which Tailwind applies only when data-selected is set", () => {
    const { container } = renderPart(Card);
    expect(container.firstElementChild).toHaveClass("data-selected:border-2", "data-selected:border-brand");
  });

  it("gives its body the 1px rule, padding and gap, and drops the rule when the Card is selected", () => {
    const { container } = renderPart(Card);
    const body = container.querySelector('[data-slot="card-body"]')!;
    expect(body).toHaveClass(
      "flex",
      "flex-col",
      "gap-3",
      "border-x",
      "border-b",
      "border-rule",
      "px-5",
      "pt-4",
      "pb-3",
      "in-data-selected:border-0",
    );
  });

  it("puts the children in the body, and the id, aria props and className on the root", () => {
    render(
      <Card aria-labelledby="t" className="w-80" id="claim">
        <CardTitle id="t">Claim</CardTitle>
      </Card>,
    );
    const root = document.getElementById("claim")!;
    expect(root).toHaveAttribute("aria-labelledby", "t");
    expect(root).toHaveAttribute("data-slot", "card");
    expect(root).toHaveClass("w-80");
    expect(root.querySelector('[data-slot="card-body"] > [data-slot="card-title"]')).toHaveTextContent(
      "Claim",
    );
  });

  it("renders no data-selected when selected is absent, false or undefined", () => {
    const absent = renderPart(Card);
    expect(absent.container.firstElementChild).not.toHaveAttribute("data-selected");
    absent.unmount();
    const off = renderPart(Card, {}, { selected: false });
    expect(off.container.firstElementChild).not.toHaveAttribute("data-selected");
    off.unmount();
    const undef = renderPart(Card, {}, { selected: undefined });
    expect(undef.container.firstElementChild).not.toHaveAttribute("data-selected");
  });

  it("renders data-selected when selected is true, and the card is still a Card", () => {
    const { container } = render(<FullCard selected />);
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("data-selected", "");
    expect(root).toHaveAttribute("data-slot", "card");
  });

  it("renders an empty body when there are no children", () => {
    const { container } = render(<Card />);
    const body = container.querySelector('[data-slot="card-body"]')!;
    expect(body).toBeInTheDocument();
    expect(body.children).toHaveLength(0);
    expect(body.textContent).toBe("");
  });

  it("gives each part its type and layout", () => {
    render(<FullCard />);
    expect(screen.getByText("lower.back.strain")).toHaveClass(
      "m-0",
      "font-serif",
      "text-2xl",
      "font-bold",
      "text-heading-2",
    );
    expect(screen.getByText("October 14, 2026")).toHaveClass(
      "m-0",
      "font-serif",
      "text-lg",
      "font-bold",
      "text-ink",
    );
    expect(screen.getByText("Lifting a box off the bottom shelf.")).toHaveClass(
      "m-0",
      "font-serif",
      "text-lg",
      "font-normal",
      "text-ink",
    );
    expect(screen.getByText("Seen at Northgate Urgent Care the same day.")).toHaveClass(
      "font-serif",
      "text-base",
      "font-normal",
      "text-ink",
    );
    expect(screen.getByText("WC-2026-0412")).toHaveClass(
      "m-0",
      "font-mono",
      "text-xs",
      "font-normal",
      "text-ink-2",
    );
    expect(screen.getByText("lower.back.strain").parentElement).toHaveClass(
      "flex",
      "flex-col",
      "items-start",
      "gap-1.5",
      "font-serif",
    );
    expect(screen.getByText("open").parentElement).toHaveClass(
      "flex",
      "flex-wrap",
      "items-center",
      "gap-x-3",
      "gap-y-1.5",
      "font-serif",
    );
    expect(screen.getByRole("button").parentElement).toHaveClass(
      "flex",
      "items-center",
      "justify-end",
      "gap-2",
      "font-serif",
    );
  });

  it("only the Card carries preflight, which resets the parts inside it", () => {
    const { container } = render(<FullCard />);
    const reset = container.querySelectorAll('[class*="preflight"]');
    expect(reset).toHaveLength(1);
    expect(reset[0]).toHaveAttribute("data-slot", "card");
  });

  it("CardTitle's as= changes the heading level", () => {
    render(<CardTitle as="h2">Posts</CardTitle>);
    expect(screen.getByRole("heading", { level: 2, name: "Posts" })).toHaveAttribute(
      "data-slot",
      "card-title",
    );
  });

  it("CardTitle as= takes the element's own props, such as a link's href", () => {
    render(
      <CardTitle as="a" href="/posts/1">
        First post
      </CardTitle>,
    );
    expect(screen.getByRole("link", { name: "First post" })).toHaveAttribute("href", "/posts/1");
  });

  it("CardDate passes dateTime through to the time element", () => {
    render(<CardDate dateTime="2026-10-14">October 14, 2026</CardDate>);
    const time = screen.getByText("October 14, 2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-10-14");
  });

  it("CardDetail renders a dt with the term and a dd with its children", () => {
    render(<CardDetail term="adjuster">R. Okafor</CardDetail>);
    const term = screen.getByText("adjuster");
    const value = screen.getByText("R. Okafor");
    expect(term.tagName).toBe("DT");
    expect(term).toHaveAttribute("data-slot", "card-detail-term");
    expect(term).toHaveClass("w-16", "shrink-0", "font-mono", "text-xs", "font-normal", "text-ink-2");
    expect(value.tagName).toBe("DD");
    expect(value).toHaveAttribute("data-slot", "card-detail-value");
    expect(value).toHaveClass("m-0", "font-serif", "text-base", "font-normal", "text-ink");
    expect(term.parentElement).toHaveAttribute("data-slot", "card-detail");
    expect(term.parentElement).toHaveClass("flex", "items-baseline", "gap-4");
  });

  it("CardDetail still renders its dt when the term is an empty string", () => {
    const { container } = render(<CardDetail term="">R. Okafor</CardDetail>);
    const term = container.querySelector('[data-slot="card-detail-term"]');
    expect(term).not.toBeNull();
    expect(term!.tagName).toBe("DT");
    expect(term!.textContent).toBe("");
  });

  it("CardDetail passes its props to the row, such as an id", () => {
    render(
      <CardDetail id="row" term="employer">
        Northgate
      </CardDetail>,
    );
    expect(document.getElementById("row")).toHaveAttribute("data-slot", "card-detail");
  });

  it.each(parts)("%s appends className after its own classes", (_name, Part, _tag, _slot, extra) => {
    const own = ownClasses(Part, extra);
    expect(own).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
    const { container } = renderPart(Part, extra, { className: "mt-4" });
    expect(container.firstElementChild!.getAttribute("class")).toBe(`${own} mt-4`);
  });

  it("uses theme utilities only, never arbitrary values", () => {
    const { container } = render(<FullCard selected />);
    const classes = [...container.querySelectorAll("[class]")].flatMap((element) => [...element.classList]);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter((name) => /-\[/.test(name))).toEqual([]);
  });
});
