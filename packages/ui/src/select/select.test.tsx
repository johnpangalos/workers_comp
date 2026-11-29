import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Select, SelectOption, type SelectProps } from "./select";

// These tests cover behaviour and the attributes and classes the styles select on.
// What those look like is checked in a real browser (the playground, tests/select.figma.spec.ts).

// jsdom has no popover API (`showPopover`), so its stylesheet keeps every `[popover]` at
// `display: none` and nothing inside can take focus. Show an open listbox (one without `hidden`) as
// a browser does once comp0 opens it.
beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = "[popover]:not([hidden]) { display: block !important; }";
  document.head.append(style);
});

const bodyParts = [
  { value: "head", label: "Head" },
  { value: "back", label: "Back" },
  { value: "shoulder", label: "Shoulder" },
  { value: "knee", label: "Knee", disabled: true },
];

// The field the tests share: Knee is disabled.
function Example(props: Partial<SelectProps>) {
  return (
    <Select
      label="Body part"
      placeholder="Select a body part"
      description="Where the injury is."
      errorMessage="Choose the injured body part."
      items={bodyParts}
      {...props}
    />
  );
}

// No class in an element's list is an arbitrary value (`w-[137px]`).
const arbitraryClasses = (element: Element) => [...element.classList].filter((name) => name.includes("["));

const trigger = () => screen.getByRole("button", { name: /Body part/ });
const listbox = () => screen.getByRole("listbox", { hidden: true });
const option = (name: string) => screen.getByRole("option", { name, hidden: true });

describe("Select", () => {
  it("renders a labelled trigger with the placeholder and the description", () => {
    render(<Example />);
    expect(trigger()).toHaveTextContent("Select a body part");
    expect(trigger()).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAccessibleDescription("Where the injury is.");
    expect(screen.queryByText("Choose the injured body part.")).not.toBeInTheDocument();
  });

  it("without a label, an aria-label names the trigger and the listbox", () => {
    render(<Select aria-label="Injury" placeholder="Select an injury" items={bodyParts} defaultOpen />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Injury");
    expect(listbox()).toHaveAccessibleName("Injury");
  });

  it("carries its own classes and appends className last", () => {
    const { container } = render(<Example className="max-w-full" id="body-part" />);
    const root = container.querySelector('[data-slot="select"]')!;
    expect(root).toHaveClass(
      "flex",
      "w-80",
      "flex-col",
      "gap-1.5",
      "font-serif",
      "text-base",
      "text-ink-2",
      "data-invalid:text-error",
    );
    expect(root.getAttribute("class")).toMatch(/^\S*preflight\S* flex .* max-w-full$/);
    expect(root).toHaveAttribute("data-placeholder", "");
    expect(trigger()).toHaveClass(
      "h-10",
      "w-full",
      "gap-3",
      "px-2.75",
      "font-serif",
      "text-lg",
      "not-data-disabled:border-b-0",
      "not-data-disabled:not-data-hovered:border-rule",
      "not-data-disabled:not-data-open:data-hovered:border-ink-3",
      "not-data-disabled:data-open:bg-brand-wash",
      "not-data-disabled:not-data-invalid:inset-shadow-underline",
      "not-data-disabled:not-data-invalid:data-open:inset-shadow-brand",
      "not-data-disabled:data-invalid:underline-stripes",
      "in-data-placeholder:text-ink-3",
      "data-disabled:border-dashed",
      "data-disabled:border-ink-3",
      "data-focus-visible:outline-dotted",
      "data-focus-visible:outline-brand",
      "data-focus-visible:outline-offset-3",
    );
    expect(trigger()).not.toHaveClass("max-w-full");
    expect(listbox()).toHaveClass("w-80", "border-2", "border-ink", "bg-paper");
    expect(listbox()).not.toHaveClass("max-w-full", "shadow-md");
    expect(option("Head")).toHaveClass(
      "px-3",
      "py-2",
      "gap-2",
      "not-data-disabled:data-highlighted:bg-link",
      "not-data-disabled:data-highlighted:text-on-link",
      "not-data-disabled:not-data-highlighted:data-selected:text-brand",
      "data-disabled:line-through",
    );
    expect(option("Head")).not.toHaveClass("decoration-dashed");
    for (const element of [root, trigger(), listbox(), option("Head")]) {
      expect(arbitraryClasses(element)).toEqual([]);
    }
  });

  it("opens on click, picks the option clicked, reports it and closes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example onValueChange={onValueChange} />);
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("data-open", "");
    await user.click(option("Shoulder"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("shoulder");
    expect(trigger()).toHaveTextContent("Shoulder");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(option("Shoulder")).toHaveAttribute("aria-selected", "true");
    expect(option("Shoulder")).toHaveAttribute("data-selected", "");
  });

  it("is reached with Tab, opens with Enter, and the arrow keys and Enter pick an option", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example defaultValue="head" onValueChange={onValueChange} />);
    await user.tab();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute("data-focus-visible", "");
    await user.keyboard("{Enter}");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(option("Head")).toHaveFocus();
    expect(option("Head")).toHaveAttribute("data-highlighted", "");
    await user.keyboard("{ArrowDown}");
    expect(option("Back")).toHaveFocus();
    expect(option("Back")).toHaveAttribute("data-highlighted", "");
    expect(option("Head")).not.toHaveAttribute("data-highlighted");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("back");
    expect(trigger()).toHaveTextContent("Back");
  });

  it("opens with Space, as a native button activates", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard(" ");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes with Escape without changing the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example defaultValue="head" onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}{Escape}");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent("Head");
  });

  it("closes when Tab moves the focus out of the listbox, as a native select does", async () => {
    // jsdom has no popover API: hide the listbox as a browser does, with a `toggle` event.
    const hidePopover = vi.fn<(this: HTMLElement) => void>(function () {
      this.dispatchEvent(Object.assign(new Event("toggle"), { oldState: "open", newState: "closed" }));
    });
    HTMLElement.prototype.hidePopover = hidePopover;
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    try {
      render(
        <>
          <Example defaultValue="head" onValueChange={onValueChange} />
          <button type="button">After</button>
        </>,
      );
      await user.tab();
      await user.keyboard("{Enter}{ArrowDown}");
      expect(option("Back")).toHaveFocus();
      await user.tab();
      expect(hidePopover).toHaveBeenCalledTimes(1);
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
      expect(onValueChange).not.toHaveBeenCalled();
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
    }
  });

  it("shows no focus ring after a pointer click", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(trigger());
    expect(trigger()).not.toHaveAttribute("data-focus-visible");
  });

  it("highlights the option the pointer moves over by focusing it", () => {
    render(<Example defaultOpen />);
    fireEvent.pointerMove(option("Back"), { pointerType: "mouse" });
    expect(option("Back")).toHaveFocus();
    expect(option("Back")).toHaveAttribute("data-highlighted", "");
    fireEvent.pointerMove(option("Knee"), { pointerType: "mouse" });
    expect(option("Knee")).not.toHaveFocus();
    expect(option("Knee")).not.toHaveAttribute("data-highlighted");
  });

  it("a disabled option can't be picked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example onValueChange={onValueChange} />);
    await user.click(trigger());
    expect(option("Knee")).toHaveAttribute("aria-disabled", "true");
    expect(option("Knee")).toHaveAttribute("data-disabled", "");
    await user.click(option("Knee"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent("Select a body part");
  });

  it("disabled: the trigger is disabled, out of the tab order, and nothing opens or fires", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <>
        <Example disabled defaultValue="head" onValueChange={onValueChange} onOpenChange={onOpenChange} />
        <button type="button">After</button>
      </>,
    );
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveAttribute("data-disabled", "");
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await user.click(trigger());
    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("invalid: the error message replaces the description and describes the trigger", () => {
    render(<Example invalid />);
    expect(trigger()).toHaveAttribute("aria-invalid", "true");
    expect(trigger()).toHaveAttribute("data-invalid", "");
    expect(trigger()).toHaveAccessibleDescription("Choose the injured body part.");
    expect(screen.queryByText("Where the injury is.")).not.toBeInTheDocument();
  });

  it("takes SelectOption children, and a controlled value follows onValueChange", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState("strain");
      return (
        <>
          <p>Selected: {value}</p>
          <Select label="Body part" value={value} onValueChange={setValue}>
            <SelectOption value="strain">Strain or sprain</SelectOption>
            <SelectOption value="cut" className="italic">
              Cut
            </SelectOption>
          </Select>
        </>
      );
    }
    render(<Controlled />);
    expect(trigger()).toHaveTextContent("Strain or sprain");
    expect(option("Cut")).toHaveClass("px-3", "not-data-disabled:data-highlighted:bg-link");
    expect(option("Cut").getAttribute("class")).toMatch(/^flex .* italic$/);
    expect(option("Strain or sprain")).not.toHaveClass("italic");
    await user.click(trigger());
    await user.click(option("Cut"));
    expect(screen.getByText("Selected: cut")).toBeInTheDocument();
    expect(trigger()).toHaveTextContent("Cut");
  });

  it("submits the selected value under its name", () => {
    render(
      <form data-testid="form">
        <Example name="bodyPart" defaultValue="back" />
      </form>,
    );
    const data = new FormData(screen.getByTestId("form") as HTMLFormElement);
    expect(data.get("bodyPart")).toBe("back");
  });

  it("marks the selected option with a ✓ after its label that screen readers skip", () => {
    render(<Example defaultValue="back" />);
    expect(option("Back")).toHaveAttribute("aria-selected", "true");
    const [label, check] = [...option("Back").children];
    expect(label).toHaveTextContent("Back");
    expect(check).toHaveTextContent("✓");
    expect(check).toHaveAttribute("aria-hidden", "true");
    // Only the selected option shows it: the others' glyph is `hidden` until `data-selected`.
    expect(check).toHaveClass("hidden", "in-data-selected:block", "font-mono");
    expect(trigger()).toHaveTextContent("Back");
    expect(trigger()).not.toHaveTextContent("✓");
  });

  it("takes the label of rich children from textValue, not from the ✓", () => {
    render(
      <Select label="Body part" defaultValue="head">
        <SelectOption value="head" textValue="Head">
          <b>Head</b>
        </SelectOption>
      </Select>,
    );
    expect(trigger()).toHaveTextContent("Head");
    expect(trigger()).not.toHaveTextContent("✓");
  });

  it("takes the label of rich children without textValue from their text, not the ✓", () => {
    render(
      <Select label="Body part" defaultValue="back">
        <SelectOption value="back">
          <b>Lower</b> back {2}
        </SelectOption>
      </Select>,
    );
    expect(trigger()).toHaveTextContent(/^Lower back 2$/);
  });

  it("draws the caret as an aria-hidden SVG in a 12px box that points up while open", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const box = trigger().lastElementChild!;
    expect(box).toHaveAttribute("aria-hidden", "true");
    expect(box).toHaveClass("size-3", "shrink-0", "text-ink-2", "in-data-disabled:text-ink-3");
    const svg = box.querySelector("svg")!;
    expect(svg).toHaveAttribute("focusable", "false");
    const [down, up] = [...svg.querySelectorAll("path")];
    // Which one shows is a CSS rule on `data-open`.
    expect(down).toHaveClass("in-data-open:hidden");
    expect(up).toHaveClass("hidden", "in-data-open:inline");
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("data-open", "");
  });

  it("invalid: a × after the label is hidden from screen readers; valid has none", () => {
    const { rerender } = render(<Example />);
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    rerender(<Example invalid />);
    const mark = screen.getByText("×");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark).toHaveClass("font-mono", "text-error");
    expect(trigger()).toHaveAccessibleName("Body part");
  });

  it("a very long option label truncates in the trigger without changing its size classes", async () => {
    const user = userEvent.setup();
    const long = "A very long label ".repeat(30).trim();
    render(<Select label="Body part" defaultValue="long" items={[{ value: "long", label: long }]} />);
    expect(trigger()).toHaveTextContent(long);
    expect(trigger()).toHaveClass("h-10", "w-full");
    const value = trigger().firstElementChild!;
    expect(value).toHaveClass("min-w-0", "flex-1", "truncate");
    await user.click(trigger());
    expect(option(long).firstElementChild).toHaveClass("min-w-0", "truncate");
  });

  it("items=[] opens an empty listbox without crashing", async () => {
    const user = userEvent.setup();
    render(<Select label="Body part" placeholder="Nothing to pick" items={[]} />);
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(listbox()).toBeInTheDocument();
    expect(within(listbox()).queryAllByRole("option", { hidden: true })).toEqual([]);
    expect(trigger()).toHaveTextContent("Nothing to pick");
  });

  it("a controlled value that points at a disabled option still shows its label", () => {
    render(<Example value="knee" onValueChange={() => {}} />);
    expect(trigger()).toHaveTextContent("Knee");
    expect(option("Knee")).toHaveAttribute("aria-selected", "true");
    expect(option("Knee")).toHaveAttribute("aria-disabled", "true");
  });

  it("with every option disabled, the arrow keys highlight none", async () => {
    const user = userEvent.setup();
    const items = bodyParts.map((item) => ({ ...item, disabled: true }));
    render(<Example items={items} />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowUp}");
    for (const name of ["Head", "Back", "Shoulder", "Knee"]) {
      expect(option(name)).not.toHaveAttribute("data-highlighted");
    }
  });

  it("a disabled Select can't be opened by click, Enter, Space, ArrowDown or typing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example disabled invalid onValueChange={onValueChange} />);
    const button = trigger();
    await user.click(button);
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyDown(button, { key: " " });
    fireEvent.keyDown(button, { key: "ArrowDown" });
    fireEvent.keyDown(button, { key: "h" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).not.toHaveBeenCalled();
    // Disabled wins over invalid in the classes: the stripes and the underline select on not-data-disabled.
    expect(button).toHaveClass(
      "not-data-disabled:data-invalid:underline-stripes",
      "data-disabled:border-dashed",
    );
  });
});
