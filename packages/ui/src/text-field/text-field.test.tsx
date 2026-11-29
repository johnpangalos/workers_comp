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
    expect(container).toHaveTextContent(/^Email$/);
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
    ["the gap between label, input and messages", "gap-2"],
  ])("the outer column has %s", (_, expected) => {
    const { container } = render(<TextField label="Email" />);
    expect(container.firstElementChild).toHaveClass(expected);
  });

  it.each([
    ["an always-on border", "border"],
    ["the border colour", "border-stone-500"],
    ["the pill radius at rest", "rounded-pill-md"],
    ["Figma's padding less the 1px border", "p-3.75"],
    ["the text size", "text-base"],
    ["the placeholder colour", "placeholder:text-stone-600"],
    [
      "the hover border, except when focused or invalid",
      "not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:border-fuchsia-700",
    ],
    [
      "the hover fill, except when focused or invalid",
      "not-data-disabled:not-data-focus-visible:data-hovered:not-data-invalid:bg-fuchsia-50",
    ],
    [
      "the invalid hover border",
      "not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:border-red-700",
    ],
    [
      "the invalid hover fill",
      "not-data-disabled:not-data-focus-visible:data-hovered:data-invalid:bg-red-50",
    ],
    ["the invalid border, except when disabled", "not-data-disabled:data-invalid:border-red-600"],
    ["the disabled fill", "data-disabled:bg-stone-100"],
    ["the disabled border", "data-disabled:border-stone-200"],
    ["the disabled text", "data-disabled:text-stone-400"],
    ["the focused border width", "data-focus-visible:border-2"],
    ["Figma's padding less the 2px focused border", "data-focus-visible:p-3.5"],
    [
      "the focused border colour, except when invalid",
      "data-focus-visible:not-data-invalid:border-fuchsia-700",
    ],
    ["the focused corners", "data-focus-visible:rounded-2xl"],
    ["the spring into focus", "data-focus-visible:ease-spring"],
    ["the spring's duration", "data-focus-visible:duration-400"],
    ["no motion under reduced motion", "motion-reduce:transition-none"],
  ])("the input has %s", (_, expected) => {
    render(<TextField label="Email" />);
    expect(screen.getByRole("textbox")).toHaveClass(expected);
  });

  it("the input does not have Button's border-0 reset, which would zero its border", () => {
    render(<TextField label="Email" />);
    expect(screen.getByRole("textbox")).not.toHaveClass("border-0");
  });

  it("styles the label, description and error message, with no arbitrary values anywhere", () => {
    const { container } = render(<TextField label="Email" description="Help" errorMessage="Wrong" invalid />);
    expect(screen.getByText("Email")).toHaveClass("text-sm", "font-semibold", "text-stone-900");
    expect(screen.getByText("Help")).toHaveClass("text-sm", "font-normal", "text-stone-600");
    expect(screen.getByRole("alert")).toHaveClass("text-sm", "font-normal", "text-red-600");
    const classes = [container, ...container.querySelectorAll("*")].flatMap((element) =>
      (element.getAttribute("class") ?? "").split(/\s+/),
    );
    expect(classes.filter((name) => name.includes("["))).toEqual([]);
  });
});
