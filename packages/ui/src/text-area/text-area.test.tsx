import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TextArea } from "./text-area";

// These tests cover behaviour and the attributes and classes the styles select on.
// What those look like is checked in a real browser (the playground, tests/text-area.figma.spec.ts).

describe("TextArea", () => {
  it("renders a native textarea named by its label", () => {
    render(<TextArea label="Injury description" placeholder="What happened?" />);
    const textarea = screen.getByRole("textbox", { name: "Injury description" });
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toHaveAttribute("placeholder", "What happened?");
    expect(textarea).toHaveClass(
      "block",
      "min-h-28",
      "w-full",
      "resize-none",
      "border",
      "border-b-0",
      "border-rule",
      "bg-paper",
      "px-3",
      "py-2.5",
      "font-serif",
      "text-lg",
      "font-normal",
      "text-ink",
      "inset-shadow-ink",
      "transition-colors",
      "outline-none",
      "placeholder:text-ink-3",
      "placeholder-shown:text-ink-3",
    );
    // Every state selects on comp0's data attributes or the textarea's own read-only.
    expect(textarea).toHaveClass(
      "not-data-disabled:not-data-invalid:inset-shadow-underline",
      "not-data-disabled:read-only:bg-wash",
      "not-data-disabled:data-invalid:underline-stripes",
      "read-only:border-dashed",
      "read-only:border-ink-3",
      "data-disabled:pointer-events-none",
      "data-disabled:border-b",
      "data-disabled:bg-transparent",
      "data-disabled:text-ink-3",
      "data-focus-visible:outline-2",
      "data-focus-visible:outline-offset-3",
      "data-focus-visible:outline-brand",
      "data-focus-visible:outline-dotted",
      "not-read-only:data-focused:bg-brand-wash",
      "not-read-only:data-focused:inset-shadow-brand",
      "data-hovered:border-ink-3",
    );
    // Those and nothing else.
    expect(textarea.classList).toHaveLength(35);
    // Theme utilities only: no arbitrary value (`w-[137px]`) in what renders.
    expect(textarea.className).not.toMatch(/\[/);
  });

  it("describes the textarea with its description", () => {
    render(<TextArea label="Injury description" description="Say when, where and how it happened." />);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Say when, where and how it happened.");
  });

  it("shows the error message only while invalid, announced and describing the textarea", () => {
    const { rerender } = render(
      <TextArea label="Injury description" description="Say how." errorMessage="Describe the injury." />,
    );
    const textarea = screen.getByRole("textbox");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Describe the injury.")).toBeNull();
    expect(textarea).not.toHaveAttribute("aria-invalid");
    expect(textarea).not.toHaveAttribute("data-invalid");

    rerender(
      <TextArea
        label="Injury description"
        description="Say how."
        errorMessage="Describe the injury."
        invalid
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Describe the injury.");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAttribute("data-invalid");
    expect(textarea).toHaveAccessibleDescription("Say how. Describe the injury.");
  });

  it("is reachable with Tab, and Enter and Space type into it as in a native textarea", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: string) => void>();
    render(<TextArea label="Notes" onChange={(event) => onChange(event.currentTarget.value)} />);
    await user.tab();
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveFocus();
    await user.keyboard("Slipped{Enter}on ice");
    expect(textarea).toHaveValue("Slipped\non ice");
    expect(onChange).toHaveBeenLastCalledWith("Slipped\non ice");
  });

  it("reports keyboard focus as data-focus-visible, the attribute the focus ring selects on", async () => {
    const user = userEvent.setup();
    render(<TextArea label="Notes" />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).not.toHaveAttribute("data-focus-visible");
    await user.tab();
    expect(textarea).toHaveAttribute("data-focus-visible");
    await user.tab();
    expect(textarea).not.toHaveAttribute("data-focus-visible");
  });

  it("reports hover as data-hovered, the attribute the hover styles select on", async () => {
    const user = userEvent.setup();
    render(<TextArea label="Notes" />);
    const textarea = screen.getByRole("textbox");
    await user.hover(textarea);
    expect(textarea).toHaveAttribute("data-hovered");
    await user.unhover(textarea);
    expect(textarea).not.toHaveAttribute("data-hovered");
  });

  it("can't be focused, typed into or hovered when disabled, and fires nothing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<() => void>();
    const onFocus = vi.fn<() => void>();
    render(<TextArea label="Notes" disabled onChange={onChange} onFocus={onFocus} />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveAttribute("data-disabled");
    await user.tab();
    expect(textarea).not.toHaveFocus();
    await user.click(textarea);
    await user.keyboard("typed");
    await user.hover(textarea);
    expect(textarea).toHaveValue("");
    expect(textarea).not.toHaveAttribute("data-hovered");
    expect(onChange).not.toHaveBeenCalled();
    expect(onFocus).not.toHaveBeenCalled();
  });

  it("works controlled, with value and onChange", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState("Hurt my ");
      return (
        <>
          <TextArea
            label="Notes"
            value={value}
            onChange={(event) => setValue(event.currentTarget.value.toUpperCase())}
          />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    const textarea = screen.getByRole("textbox");
    await user.click(textarea);
    await user.keyboard("back");
    expect(textarea).toHaveValue("HURT MY BACK");
    expect(screen.getByRole("status")).toHaveTextContent("HURT MY BACK");
  });

  it("passes native props to the textarea and marks it required", () => {
    render(<TextArea label="Notes" name="notes" rows={8} required id="notes" defaultValue="Hello" />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("name", "notes");
    expect(textarea).toHaveAttribute("rows", "8");
    expect(textarea).toHaveAttribute("id", "notes");
    expect(textarea).toBeRequired();
    expect(textarea).toHaveValue("Hello");
  });

  it("appends className to the field's own classes", () => {
    const { container } = render(<TextArea label="Notes" className="w-full" />);
    const field = container.firstElementChild!;
    expect(field).toHaveClass("flex", "w-80", "flex-col", "gap-1.5");
    // The field's five (its preflight first) and the consumer's, nothing of the textarea's.
    expect(field.className).toMatch(/^\S*preflight\S* /);
    expect(field.classList).toHaveLength(6);
    // Last and as given, so it isn't scoped and a consumer's utilities override the field's.
    expect(field.getAttribute("class")).toMatch(/ w-full$/);
    expect(field.className).not.toMatch(/\[/);
    expect(field).toContainElement(screen.getByRole("textbox"));
  });

  it("shows a description or error message of 0 in its place, not as a bare 0", () => {
    render(<TextArea label="Claims open" description={0} errorMessage={0} invalid />);
    expect(screen.getByRole("alert")).toHaveTextContent("0");
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("0 0");
  });

  it("shows no description, error message or foot for false or an empty string", () => {
    const { container } = render(
      <TextArea label="What happened" description={false} errorMessage="" invalid />,
    );
    expect(container).toHaveTextContent(/^What happened×$/);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
  });

  it("styles the label, description and error message in the serif", () => {
    render(<TextArea label="What happened" description="Help" errorMessage="Wrong" invalid />);
    expect(screen.getByText("What happened")).toHaveClass("font-serif", "text-base", "font-bold", "text-ink");
    expect(screen.getByText("Help")).toHaveClass("flex-1");
    // The foot sets the description's type, so the count beside it is measured by it too.
    expect(screen.getByText("Help").parentElement).toHaveClass(
      "font-serif",
      "text-base",
      "font-normal",
      "text-ink-2",
    );
    expect(screen.getByRole("alert")).toHaveClass("font-serif", "text-base", "font-normal", "text-error");
  });

  it("marks an invalid field's label with a ×, which isn't part of the textarea's name", () => {
    const { rerender } = render(<TextArea label="What happened" />);
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    rerender(<TextArea label="What happened" invalid />);
    expect(screen.getByText("×")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("textbox")).toHaveAccessibleName("What happened");
  });

  it("with maxLength, counts the characters typed against it, in the foot beside the description", async () => {
    const user = userEvent.setup();
    render(<TextArea label="What happened" description="Help" maxLength={500} />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("maxlength", "500");
    const count = screen.getByText("0 / 500");
    expect(count).toHaveClass("font-mono", "text-xs", "font-normal", "text-ink-2", "tabular-nums");
    expect(count.parentElement).toBe(screen.getByText("Help").parentElement);
    expect(count.parentElement).toHaveClass("flex", "items-baseline", "gap-3");
    await user.type(textarea, "Slipped");
    expect(count).toHaveTextContent("7 / 500");
  });

  it("counts a controlled value and a default value", () => {
    const { rerender } = render(<TextArea label="Notes" maxLength={20} defaultValue="Hello" />);
    expect(screen.getByText("5 / 20")).toBeInTheDocument();
    rerender(<TextArea label="Notes" maxLength={20} value="Hi" onChange={() => {}} />);
    expect(screen.getByText("2 / 20")).toBeInTheDocument();
  });

  it("shows no count without maxLength, and no foot without a description or a count", () => {
    const { container } = render(<TextArea label="Notes" />);
    expect(screen.queryByText(/\//)).not.toBeInTheDocument();
    expect(container.firstElementChild!.children).toHaveLength(2);
  });

  it("read-only: the textarea can be focused and read but not typed in", async () => {
    const user = userEvent.setup();
    render(<TextArea label="Notes" readOnly defaultValue="Filed" />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("readonly");
    await user.tab();
    expect(textarea).toHaveFocus();
    await user.type(textarea, "x");
    expect(textarea).toHaveValue("Filed");
  });
});
