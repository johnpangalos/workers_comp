import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert, type AlertTone } from "./alert";

// These tests cover structure and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground).

const tones: AlertTone[] = ["info", "success", "warning", "error"];

const colorOf: Record<AlertTone, string> = { info: "blue", success: "green", warning: "amber", error: "red" };

// The classes a plain info alert renders with: the Alert's own, with no className.
function ownClasses() {
  const { container, unmount } = render(<Alert title="Own">Text</Alert>);
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

describe("Alert", () => {
  it("renders a div with the title, then the description, and no role", () => {
    const { container } = render(<Alert title="Draft">This post is not published</Alert>);
    const alert = container.firstElementChild!;
    expect(alert.tagName).toBe("DIV");
    expect(alert).not.toHaveAttribute("role");
    expect(alert).toHaveAttribute("data-tone", "info");
    const [title, description] = [...alert.children];
    expect(title).toHaveAttribute("data-slot", "title");
    expect(title).toHaveTextContent("Draft");
    expect(description).toHaveAttribute("data-slot", "description");
    expect(description).toHaveTextContent("This post is not published");
  });

  it.each(tones)("tone=%s sets data-tone on the alert and its description", (tone) => {
    const { container } = render(
      <Alert tone={tone} title="Title">
        Text
      </Alert>,
    );
    const alert = container.firstElementChild!;
    expect(alert).toHaveAttribute("data-tone", tone);
    expect(screen.getByText("Text")).toHaveAttribute("data-tone", tone);
  });

  it.each(tones)("tone=%s is the theme's 50 fill, 200 border, 900 title and 800 text", (tone) => {
    const color = colorOf[tone];
    const { container } = render(
      <Alert tone={tone} title="Title">
        Text
      </Alert>,
    );
    // The title is the Alert's own text: it carries the 900 and semibold, and the description
    // overrides them.
    expect(container.firstElementChild).toHaveClass(
      "font-semibold",
      `data-[tone=${tone}]:bg-${color}-50`,
      `data-[tone=${tone}]:border-${color}-200`,
      `data-[tone=${tone}]:text-${color}-900`,
    );
    expect(screen.getByText("Text")).toHaveClass("font-normal");
    expect(screen.getByText("Text")).toHaveClass(`data-[tone=${tone}]:text-${color}-800`);
  });

  it("uses theme utilities only, never arbitrary values", () => {
    const { container } = render(<Alert title="Title">Text</Alert>);
    const alert = container.firstElementChild!;
    const classes = [...alert.classList, ...[...alert.children].flatMap((child) => [...child.classList])];
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter((name) => /(?<!data)-\[/.test(name))).toEqual([]);
  });

  it("leaves out the title, or the description, when it isn't given", () => {
    const { container: noTitle } = render(<Alert>Only text</Alert>);
    expect(noTitle.querySelector('[data-slot="title"]')).toBeNull();
    expect(noTitle.querySelector('[data-slot="description"]')).toHaveTextContent("Only text");
    const { container: noText } = render(<Alert title="Only a title" />);
    expect(noText.querySelector('[data-slot="description"]')).toBeNull();
    expect(noText.querySelector('[data-slot="title"]')).toHaveTextContent("Only a title");
  });

  it.each([null, false, ""])("title=%j or children=%j renders no element for it", (empty) => {
    const { container } = render(<Alert title={empty}>{empty}</Alert>);
    expect(container.querySelector('[data-slot="title"]')).toBeNull();
    expect(container.querySelector('[data-slot="description"]')).toBeNull();
  });

  it("title={0} and children={0} render the 0", () => {
    const { container } = render(<Alert title={0}>{0}</Alert>);
    expect(container.querySelector('[data-slot="title"]')).toHaveTextContent("0");
    expect(container.querySelector('[data-slot="description"]')).toHaveTextContent("0");
  });

  it("passes a role and other props through to the div", () => {
    render(
      <Alert role="alert" id="failed" tone="error" title="Couldn't save">
        Try again.
      </Alert>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("id", "failed");
    expect(alert).toHaveTextContent("Couldn't save");
  });

  it("holds rich content in the description", () => {
    render(
      <Alert title="Failed">
        Try again or <a href="/help">get help</a>.
      </Alert>,
    );
    expect(
      screen.getByRole("link", { name: "get help" }).closest('[data-slot="description"]'),
    ).not.toBeNull();
  });

  it("appends className after its own classes", () => {
    const own = ownClasses();
    const { container } = render(
      <Alert className="mb-4" title="Own">
        Text
      </Alert>,
    );
    expect(container.firstElementChild!.getAttribute("class")).toBe(`${own} mb-4`);
  });

  it("carries no stray class entries when className is missing", () => {
    expect(ownClasses()).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
  });
});
