import { fireEvent, render, screen } from "@testing-library/react";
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
      "gap-2",
      "text-sm",
      "font-semibold",
      "text-stone-900",
    );
    expect(root.getAttribute("class")).toMatch(/^\S*preflight\S* flex .* max-w-full$/);
    expect(root).toHaveAttribute("data-placeholder", "");
    expect(trigger()).toHaveClass(
      "flex",
      "gap-2",
      "rounded-pill-md",
      "border",
      "border-stone-500",
      "p-3.75",
      "text-base",
      "transition-colors-radius",
      "duration-150",
      "ease-in-out",
      "motion-reduce:transition-none",
      "not-data-disabled:in-data-placeholder:text-stone-600",
      "data-disabled:border-stone-200",
      "data-disabled:bg-stone-100",
      "not-data-disabled:data-open:rounded-2xl",
      "not-data-disabled:data-open:border-2",
      "not-data-disabled:data-open:p-3.5",
      "not-data-disabled:data-open:duration-400",
      "not-data-disabled:data-open:ease-spring",
      "not-data-disabled:not-data-open:data-focus-visible:border-2",
      "not-data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:bg-fuchsia-50",
      "not-data-invalid:not-data-disabled:data-open:border-fuchsia-700",
      "data-invalid:not-data-disabled:data-open:border-red-600",
      "data-invalid:not-data-disabled:not-data-open:not-data-focus-visible:data-hovered:border-red-700",
    );
    expect(trigger()).not.toHaveClass("max-w-full");
    // The 2px border is the focus indicator: no ring, and no absolutely placed chevron.
    expect([...trigger().classList].filter((name) => /(^|:)ring-/.test(name))).toEqual([]);
    expect(trigger()).not.toHaveClass("relative");
    const chevron = trigger().querySelector("svg")!;
    expect(chevron).toHaveClass("size-4", "shrink-0", "text-stone-600", "in-data-disabled:text-stone-400");
    expect(chevron).not.toHaveClass("absolute");
    expect(chevron.previousElementSibling).toHaveClass("min-w-0", "flex-1", "truncate");
    expect(listbox()).toHaveClass("w-80", "rounded-4xl", "bg-white", "shadow-lg");
    expect(listbox()).not.toHaveClass("border");
    expect(listbox()).not.toHaveClass("max-w-full");
    expect(listbox().firstElementChild).toHaveClass("flex", "flex-col", "gap-1", "p-3");
    expect(option("Head")).toHaveClass(
      "rounded-pill-sm",
      "px-4",
      "py-2",
      "text-base",
      "transition-colors",
      "duration-150",
      "ease-in-out",
      "motion-reduce:transition-none",
      "not-data-selected:data-highlighted:bg-fuchsia-100",
      "not-data-selected:data-highlighted:text-fuchsia-950",
      "not-data-disabled:data-selected:rounded-xl",
      "not-data-disabled:data-selected:font-semibold",
      "not-data-disabled:data-selected:text-white",
      "not-data-disabled:data-selected:not-data-highlighted:bg-fuchsia-700",
      "not-data-disabled:data-selected:data-highlighted:bg-fuchsia-800",
      "data-disabled:text-stone-400",
    );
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

  it("shows no keyboard-focus look (data-focus-visible) after a pointer click", async () => {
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

  it("a selected option that has focus is selected and highlighted at once (selected-highlighted)", () => {
    render(<Example defaultValue="back" defaultOpen />);
    fireEvent.pointerMove(option("Back"), { pointerType: "mouse" });
    expect(option("Back")).toHaveFocus();
    expect(option("Back")).toHaveAttribute("data-highlighted", "");
    expect(option("Back")).toHaveAttribute("data-selected");
    expect(option("Back")).toHaveClass("not-data-disabled:data-selected:data-highlighted:bg-fuchsia-800");
    // Pointing elsewhere leaves it selected, not highlighted.
    fireEvent.pointerMove(option("Head"), { pointerType: "mouse" });
    expect(option("Back")).not.toHaveAttribute("data-highlighted");
    expect(option("Back")).toHaveAttribute("data-selected");
  });

  it("an option's label is in its own element, and labels the option", () => {
    render(<Example defaultOpen />);
    expect(option("Shoulder").firstElementChild).toHaveTextContent("Shoulder");
    expect(option("Shoulder")).toHaveAccessibleName("Shoulder");
  });

  it("invalid and disabled: the trigger is disabled, the disabled colours win", () => {
    render(<Example invalid disabled />);
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveAttribute("data-disabled");
    expect(trigger()).toHaveAttribute("data-invalid");
    // Every invalid colour rule selects on not-data-disabled, so only the disabled ones match.
    const invalid = [...trigger().classList].filter((name) => name.startsWith("data-invalid:"));
    expect(invalid.length).toBeGreaterThan(0);
    for (const name of invalid) expect(name).toContain("not-data-disabled:");
  });

  it("a very long selected label truncates beside the chevron", () => {
    const long = "Upper and lower back, both shoulders, and the left hand ".repeat(3).trim();
    render(<Select aria-label="Injury" defaultValue="long" items={[{ value: "long", label: long }]} />);
    const value = screen.getByRole("button").querySelector("svg")!.previousElementSibling!;
    expect(value).toHaveTextContent(long);
    expect(value).toHaveClass("min-w-0", "flex-1", "truncate");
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
    expect(option("Cut")).toHaveClass("px-4", "not-data-selected:data-highlighted:bg-fuchsia-100");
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
});
