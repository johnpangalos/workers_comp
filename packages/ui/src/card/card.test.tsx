import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

// These tests cover structure and the classes each part renders with. What they look like is
// checked in a real browser (the playground's Figma comparison).

const parts = [
  ["Card", Card, "DIV", "card"],
  ["CardHeader", CardHeader, "DIV", "card-header"],
  ["CardTitle", CardTitle, "H3", "card-title"],
  ["CardDescription", CardDescription, "P", "card-description"],
  ["CardContent", CardContent, "DIV", "card-content"],
  ["CardFooter", CardFooter, "DIV", "card-footer"],
] as const;

// The classes a part renders with on its own: its own, with no className.
function ownClasses(Part: (props: ComponentProps<"div">) => React.ReactNode) {
  const { container, unmount } = render(<Part>Own</Part>);
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

function FullCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Report an injury</CardTitle>
        <CardDescription>Tell us what happened.</CardDescription>
      </CardHeader>
      <CardContent>We review new claims within two working days.</CardContent>
      <CardFooter>
        <button type="button">Submit</button>
      </CardFooter>
    </Card>
  );
}

describe("Card", () => {
  it.each(parts)("%s renders a %s marked data-slot=%s", (_name, Part, tag, slot) => {
    const { container } = render(<Part>Text</Part>);
    const element = container.firstElementChild!;
    expect(element.tagName).toBe(tag);
    expect(element).toHaveAttribute("data-slot", slot);
    expect(element).toHaveTextContent("Text");
  });

  it("nests the parts as Figma does, and the title is a heading", () => {
    render(<FullCard />);
    const card = screen
      .getByRole("heading", { level: 3, name: "Report an injury" })
      .closest('[data-slot="card"]')!;
    expect([...card.children].map((child) => child.getAttribute("data-slot"))).toEqual([
      "card-header",
      "card-content",
      "card-footer",
    ]);
  });

  it("is Figma's box: white, gray-200 border, radius-lg, shadow-sm, gap 4, filling its container", () => {
    const { container } = render(<Card />);
    expect(container.firstElementChild).toHaveClass(
      "flex",
      "w-full",
      "flex-col",
      "gap-4",
      "rounded-lg",
      "border",
      "border-gray-200",
      "bg-white",
      // 24px from the outer edge, as Figma's stroke sits inside its padding: 1px border + 23px.
      "p-5.75",
      "shadow-sm",
    );
  });

  it("gives each part Figma's type and layout", () => {
    render(<FullCard />);
    expect(screen.getByText("Report an injury")).toHaveClass("text-lg", "font-semibold", "text-gray-900");
    expect(screen.getByText("Tell us what happened.")).toHaveClass("text-sm", "font-normal", "text-gray-600");
    expect(screen.getByText(/We review/)).toHaveClass("text-sm", "font-normal", "text-gray-700");
    const header = screen.getByText("Report an injury").parentElement!;
    expect(header).toHaveClass("flex", "flex-col", "items-start", "gap-1.5");
    const footer = screen.getByRole("button").parentElement!;
    expect(footer).toHaveClass("flex", "items-center", "justify-end", "gap-2");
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

  it("uses theme utilities only, never arbitrary values", () => {
    const { container } = render(<FullCard />);
    const classes = [...container.querySelectorAll("[data-slot]")].flatMap((element) => [
      ...element.classList,
    ]);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter((name) => /-\[/.test(name))).toEqual([]);
  });

  it.each(parts)("%s appends className after its own classes", (_name, Part) => {
    const own = ownClasses(Part as (props: ComponentProps<"div">) => React.ReactNode);
    expect(own).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
    const { container } = render(<Part className="mt-4">Text</Part>);
    expect(container.firstElementChild!.getAttribute("class")).toBe(`${own} mt-4`);
  });

  it("CardTitle as= takes the element's own props, such as a link's href", () => {
    render(
      <CardTitle as="a" href="/posts/1">
        First post
      </CardTitle>,
    );
    expect(screen.getByRole("link", { name: "First post" })).toHaveAttribute("href", "/posts/1");
  });

  it("passes props through, such as an id and an aria-labelledby", () => {
    render(
      <Card aria-labelledby="t" id="claim">
        <CardTitle id="t">Claim</CardTitle>
      </Card>,
    );
    const card = document.getElementById("claim")!;
    expect(card).toHaveAttribute("aria-labelledby", "t");
    expect(card).toHaveAttribute("data-slot", "card");
  });
});
