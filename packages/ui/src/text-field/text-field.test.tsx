import { createRef, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TextField } from "./text-field";

// These tests cover behaviour and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground's Figma spec).

describe("TextField", () => {
  it("renders a text input named by its label", () => {
    render(<TextField label="Email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input.tagName).toBe("INPUT");
    expect(screen.getByText("Email").tagName).toBe("LABEL");
  });

  it("is described by its description", () => {
    render(<TextField label="Email" description="We'll send updates about your claim here." />);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
      "We'll send updates about your claim here.",
    );
  });

  it("shows the error message only while invalid, as an alert that describes the input", () => {
    const field = (invalid: boolean) => (
      <TextField
        label="Email"
        description="Help"
        errorMessage="Enter a valid email address."
        invalid={invalid}
      />
    );
    const { rerender } = render(field(false));
    expect(screen.queryByText("Enter a valid email address.")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("textbox")).not.toHaveAttribute("data-invalid");

    rerender(field(true));
    const input = screen.getByRole("textbox");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("data-invalid", "");
    expect(input).toHaveAccessibleDescription("Help Enter a valid email address.");
  });

  it("shows a description or error message of 0 in its place, not as a bare 0", () => {
    render(<TextField label="Claims open" description={0} errorMessage={0} invalid />);
    const input = screen.getByRole("textbox");
    expect(screen.getByRole("alert")).toHaveTextContent("0");
    expect(input).toHaveAccessibleDescription("0 0");
  });

  it("shows no description or error message for false or an empty string", () => {
    const { container } = render(<TextField label="Email" description={false} errorMessage="" invalid />);
    // The label and its invalid mark, and nothing after them.
    expect(container).toHaveTextContent(/^Email×$/);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
  });

  it("passes the input props through: name, type, placeholder, autoComplete and ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextField
        label="Email"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        ref={ref}
      />,
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("placeholder", "you@example.com");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(ref.current).toBe(input);
  });

  it("uses id for the input", () => {
    render(<TextField label="Email" id="claimant-email" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("id", "claimant-email");
  });

  it("required makes the input required", () => {
    render(<TextField label="Email" required />);
    expect(screen.getByRole("textbox")).toBeRequired();
  });

  it("is uncontrolled with defaultValue and calls onChange with each value typed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: string) => void>();
    render(<TextField label="Name" defaultValue="Jo" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("Jo");
    await user.type(input, "y");
    expect(input).toHaveValue("Joy");
    expect(onChange).toHaveBeenLastCalledWith("Joy");
  });

  it("is controlled with value and onChange", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState("");
      return (
        <>
          <TextField label="Name" value={value} onChange={(next) => setValue(next.toUpperCase())} />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.type(screen.getByRole("textbox"), "ab");
    expect(screen.getByRole("textbox")).toHaveValue("AB");
    expect(screen.getByRole("status")).toHaveTextContent("AB");
  });

  it("a controlled value without onChange stays as it is", async () => {
    const user = userEvent.setup();
    render(<TextField label="Name" value="Fixed" />);
    await user.type(screen.getByRole("textbox"), "x");
    expect(screen.getByRole("textbox")).toHaveValue("Fixed");
  });

  it("is reached by Tab, which shows the focus ring", async () => {
    const user = userEvent.setup();
    render(<TextField label="Email" />);
    const input = screen.getByRole("textbox");
    expect(input).not.toHaveAttribute("data-focus-visible");
    await user.tab();
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("data-focus-visible", "");
    await user.tab();
    expect(input).not.toHaveFocus();
    expect(input).not.toHaveAttribute("data-focus-visible");
  });

  it("a click on the label focuses the input", async () => {
    const user = userEvent.setup();
    render(<TextField label="Email" />);
    await user.click(screen.getByText("Email"));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("Enter in the input submits its form, as a native input does", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(event: SubmitEvent) => void>((event) => event.preventDefault());
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <TextField label="Email" name="email" />
        <button type="submit">Send</button>
      </form>,
    );
    await user.type(screen.getByRole("textbox"), "a{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("reports hover as data-hovered", async () => {
    const user = userEvent.setup();
    render(<TextField label="Email" />);
    const input = screen.getByRole("textbox");
    expect(input).not.toHaveAttribute("data-hovered");
    await user.hover(input);
    expect(input).toHaveAttribute("data-hovered");
  });

  it("when disabled: the input is disabled, can't be focused, typed in or hovered, and onChange never fires", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: string) => void>();
    render(<TextField label="Email" disabled defaultValue="" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute("data-disabled", "");
    await user.tab();
    expect(input).not.toHaveFocus();
    await user.hover(input);
    expect(input).not.toHaveAttribute("data-hovered");
    await user.type(input, "abc");
    expect(input).toHaveValue("");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("appends className to the outer column, after its own, and leaves the input's classes alone", () => {
    const plain = render(<TextField label="Email" />).container;
    const custom = render(<TextField label="Email" className="w-full" />).container;
    const classes = (element: Element | null) => element!.getAttribute("class")!;
    expect(classes(custom.firstElementChild)).toBe(`${classes(plain.firstElementChild)} w-full`);
    expect(classes(custom.querySelector("input"))).toBe(classes(plain.querySelector("input")));
  });

  it.each([
    ["the column", "flex-col"],
    ["the Figma width", "w-80"],
    ["the gap between label, input and messages", "gap-1.5"],
  ])("the outer column has %s", (_, expected) => {
    const { container } = render(<TextField label="Email" />);
    expect(container.firstElementChild).toHaveClass(expected);
  });

  it.each([
    ["the Figma height", "h-10"],
    ["a border on three sides", "border border-b-0"],
    ["the border colour", "border-rule"],
    ["the padding", "px-3"],
    ["the serif type", "font-serif text-lg font-normal"],
    [
      "the underline, except when invalid or disabled",
      "not-data-disabled:not-data-invalid:inset-shadow-underline",
    ],
    ["the underline in ink", "inset-shadow-ink"],
    ["the error stripes, except when disabled", "not-data-disabled:data-invalid:underline-stripes"],
    ["the placeholder colour", "placeholder:text-ink-3"],
    ["the hover border", "data-hovered:border-ink-3"],
    ["the read-only edge", "read-only:border-dashed read-only:border-ink-3"],
    ["the read-only fill", "not-data-disabled:read-only:bg-wash"],
    ["the focus fill", "not-read-only:data-focused:bg-brand-wash"],
    ["the focus underline", "not-read-only:data-focused:inset-shadow-brand"],
    ["the dotted focus ring", "data-focus-visible:outline-2 data-focus-visible:outline-dotted"],
    [
      "the focus ring colour and offset",
      "data-focus-visible:outline-brand data-focus-visible:outline-offset-3",
    ],
    ["the disabled edge on four sides with no fill", "data-disabled:border-b data-disabled:bg-transparent"],
    ["the disabled text", "data-disabled:text-ink-3"],
  ])("the input has %s", (_, expected) => {
    render(<TextField label="Email" />);
    expect(screen.getByRole("textbox")).toHaveClass(...expected.split(" "));
  });

  it("the input does not have Button's border-0 reset, which would zero its border", () => {
    render(<TextField label="Email" />);
    expect(screen.getByRole("textbox")).not.toHaveClass("border-0");
  });

  it("styles the label, description and error message, with no arbitrary values anywhere", () => {
    const { container } = render(<TextField label="Email" description="Help" errorMessage="Wrong" invalid />);
    expect(screen.getByText("Email")).toHaveClass("font-serif", "text-base", "font-bold", "text-ink");
    expect(screen.getByText("Help")).toHaveClass("font-serif", "text-base", "font-normal", "text-ink-2");
    expect(screen.getByRole("alert")).toHaveClass("font-serif", "text-base", "font-normal", "text-error");
    const classes = [container, ...container.querySelectorAll("*")].flatMap((element) =>
      (element.getAttribute("class") ?? "").split(/\s+/),
    );
    expect(classes.filter((name) => name.includes("["))).toEqual([]);
  });

  it("marks an invalid field's label with a ×, which isn't part of the input's name", () => {
    const { rerender } = render(<TextField label="Claim number" />);
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    rerender(<TextField label="Claim number" invalid />);
    const mark = screen.getByText("×");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark).toHaveClass("font-mono", "text-sm", "text-error");
    expect(mark.parentElement).toBe(screen.getByText("Claim number"));
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Claim number");
  });

  it("reports a disabled field on its label, which the label's colour selects on", () => {
    const { rerender } = render(<TextField label="Email" />);
    expect(screen.getByText("Email")).not.toHaveAttribute("data-disabled");
    rerender(<TextField label="Email" disabled />);
    expect(screen.getByText("Email")).toHaveAttribute("data-disabled", "");
    expect(screen.getByText("Email")).toHaveClass("data-disabled:text-ink-3");
  });

  it("read-only: the input can be focused and read but not typed in", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: string) => void>();
    render(<TextField label="Claim number" readOnly defaultValue="WC-2026-0412" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("readonly");
    await user.tab();
    expect(input).toHaveFocus();
    await user.type(input, "9");
    expect(input).toHaveValue("WC-2026-0412");
    expect(onChange).not.toHaveBeenCalled();
  });
});
