import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";

// These tests cover behaviour and the data attributes the styles select on.
// What those attributes look like is checked in a real browser (the playground).

describe("Button", () => {
  it("renders a native button that defaults to type=button", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.tagName).toBe("BUTTON");
    // A bare <button> inside a <form> submits it; opting in should be explicit.
    expect(button).toHaveAttribute("type", "button");
  });

  it("uses the Figma default, variant=filled, and has one size", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-variant", "filled");
    expect(button).not.toHaveAttribute("data-size");
  });

  it.each(["filled", "outlined", "text", "destructive"] as const)(
    "variant=%s sets data-variant",
    (variant) => {
      render(<Button variant={variant}>Label</Button>);
      expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant);
    },
  );

  it("rejects the old variant values and the size prop at the type level", () => {
    // @ts-expect-error "tonal" was removed in the Footnote style
    render(<Button variant="tonal">Old</Button>);
    // @ts-expect-error "accent" was removed in the Footnote style
    render(<Button variant="accent">Old</Button>);
    // @ts-expect-error the Button has one size
    render(<Button size="md">Old</Button>);
    // From plain JS an old value still renders, with no variant styles of its own.
    expect(screen.getAllByRole("button", { name: "Old" })[0]).toHaveAttribute("data-variant", "tonal");
  });

  it("carries only its own classes by default", () => {
    render(<Button>Label</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("inline-flex", "data-[variant=filled]:bg-brand");
    // No trace of the missing className: no empty, "undefined" or "false" entries.
    expect(button.getAttribute("class")).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
  });

  it("appends className after its own", () => {
    const { rerender } = render(<Button>Label</Button>);
    const own = screen.getByRole("button").getAttribute("class");
    rerender(<Button className="w-full">Label</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("class", `${own} w-full`);
  });

  it("calls onClick when clicked and is reachable with Tab", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(<Button onClick={onClick}>Label</Button>);
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("does not fire onClick when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Button disabled onClick={onClick}>
        Label
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("data-disabled");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("reports hover as data-hovered, the attribute the hover styles select on", async () => {
    const user = userEvent.setup();
    render(<Button>Label</Button>);
    const button = screen.getByRole("button");
    expect(button).not.toHaveAttribute("data-hovered");
    await user.hover(button);
    expect(button).toHaveAttribute("data-hovered");
  });

  it("pending disables the button and sets aria-busy", () => {
    render(<Button pending>Saving</Button>);
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("data-pending");
  });

  it("reports a press as data-pressed while the pointer is down, and clears it on release", async () => {
    const user = userEvent.setup();
    render(<Button>Label</Button>);
    const button = screen.getByRole("button");
    await user.pointer({ keys: "[MouseLeft>]", target: button });
    expect(button).toHaveAttribute("data-pressed");
    await user.pointer({ keys: "[/MouseLeft]", target: button });
    expect(button).not.toHaveAttribute("data-pressed");
  });

  it("clears data-pressed when a press is dragged off the button", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Button>Label</Button>
        <p>Elsewhere</p>
      </>,
    );
    const button = screen.getByRole("button");
    await user.pointer({ keys: "[MouseLeft>]", target: button });
    expect(button).toHaveAttribute("data-pressed");
    await user.pointer({ target: screen.getByText("Elsewhere") });
    expect(button).not.toHaveAttribute("data-pressed");
  });

  it("reports a held Space or Enter as data-pressed", async () => {
    const user = userEvent.setup();
    render(<Button>Label</Button>);
    const button = screen.getByRole("button");
    await user.tab();
    await user.keyboard("[Space>]");
    expect(button).toHaveAttribute("data-pressed");
    await user.keyboard("[/Space]");
    expect(button).not.toHaveAttribute("data-pressed");
    await user.keyboard("[Enter>]");
    expect(button).toHaveAttribute("data-pressed");
    await user.keyboard("[/Enter]");
    expect(button).not.toHaveAttribute("data-pressed");
  });

  it.each([
    ["disabled", { disabled: true }],
    ["pending", { pending: true }],
  ] as const)("is never pressed while %s", async (_, props) => {
    const user = userEvent.setup();
    render(<Button {...props}>Label</Button>);
    const button = screen.getByRole("button");
    await user.pointer({ keys: "[MouseLeft>]", target: button });
    expect(button).not.toHaveAttribute("data-pressed");
    expect(button).toHaveAttribute("data-disabled");
  });

  it("selects its pressed look only when not disabled", () => {
    render(<Button>Label</Button>);
    // A button that turns disabled (or pending) mid-press keeps comp0's data-pressed until the
    // release; these classes don't match it then.
    const button = screen.getByRole("button");
    expect(button).toHaveClass(
      "not-data-disabled:data-pressed:bg-transparent",
      "not-data-[variant=text]:not-data-disabled:data-pressed:border-0",
    );
    expect(button.querySelector("[aria-hidden]")).toHaveClass(
      "group-data-pressed/button:group-not-data-disabled/button:block",
    );
  });

  it("draws the press shape behind the label, hidden from assistive technology", () => {
    render(<Button>Label</Button>);
    const button = screen.getByRole("button", { name: "Label" });
    const press = button.firstElementChild!;
    expect(press.tagName).toBe("SPAN");
    expect(press).toHaveAttribute("aria-hidden", "true");
    expect(press).toBeEmptyDOMElement();
    expect(press).toHaveClass("hidden", "animate-breathe", "-z-10", "motion-reduce:scale-96");
    expect(button).toHaveClass("group/button", "isolate", "relative");
  });

  it("keeps a touch press from selecting text, highlighting or opening a callout", () => {
    render(<Button>Label</Button>);
    expect(screen.getByRole("button")).toHaveClass("select-none", "tap-highlight-none", "touch-callout-none");
  });
});
