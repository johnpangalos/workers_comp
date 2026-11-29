import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tooltip } from "./tooltip";

// These tests cover behaviour and the data attributes the styles select on. What the tip looks
// like, and where it sits, is checked in a real browser (the playground): jsdom has no popover
// or anchor positioning.

// An arbitrary value is `w-[137px]` or `text-[#…]`; a data attribute selector is `data-[…]`.
const arbitraryValues = (element: Element) =>
  [...element.classList].filter((name) => /(?<!data)-\[/.test(name));

const trigger = (name = "Svelte") => screen.getByRole("button", { name });
// A tip is `hidden` while closed. (jsdom has no popover API, so it never shows the open ones: they
// are found by their attribute, not by their role in the accessibility tree.)
const openTips = () => [...document.querySelectorAll<HTMLElement>("[role=tooltip]:not([hidden])")];
const tip = () => openTips()[0] ?? null;
const hiddenTip = (container: HTMLElement) => container.querySelector("[role=tooltip]")!;

afterEach(() => {
  vi.useRealTimers();
});

describe("Tooltip", () => {
  it("renders a button trigger with the label, and a closed tip with the content", () => {
    const { container } = render(<Tooltip content="Svelte in Swedish means starving.">Svelte</Tooltip>);
    const button = trigger();
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveTextContent("Svelte");
    expect(button).not.toHaveAttribute("aria-describedby");
    expect(tip()).toBeNull();
    const closed = hiddenTip(container);
    expect(closed).toHaveAttribute("hidden");
    expect(closed).toHaveTextContent("Svelte in Swedish means starving.");
    expect(closed).toHaveClass("not-data-open:hidden");
  });

  it("carries the preflight reset on its outermost element, which makes no box", () => {
    const { container } = render(<Tooltip content="Tip">Word</Tooltip>);
    const root = container.firstElementChild!;
    expect(root.className).toMatch(/^\S*preflight\S* /);
    expect(root).toHaveClass("contents");
    expect(root.contains(trigger("Word"))).toBe(true);
    expect(root.contains(hiddenTip(container))).toBe(true);
  });

  it("styles the trigger: serif ink text with a dotted brand underline and a help cursor", () => {
    render(<Tooltip content="Tip">Word</Tooltip>);
    expect(trigger("Word")).toHaveClass(
      "cursor-help",
      "font-serif",
      "text-lg",
      "font-normal",
      "text-ink",
      "underline",
      "decoration-brand",
      "decoration-dotted",
      "decoration-2",
      "underline-offset-5",
      "outline-none",
      "data-focus-visible:outline-2",
      "data-focus-visible:outline-offset-3",
      "data-focus-visible:outline-dotted",
      "data-focus-visible:outline-brand",
    );
  });

  it("styles the tip: a centred column that fades in, and a square brand box with the arrow below", () => {
    const { container } = render(<Tooltip content="Tip text">Word</Tooltip>);
    const popover = hiddenTip(container);
    expect(popover).toHaveClass(
      "flex",
      "max-w-3xs",
      "flex-col",
      "items-center",
      "opacity-100",
      "starting:opacity-0",
      "transition-all",
      "transition-discrete",
      "duration-150",
      "ease-in-out",
      "motion-reduce:transition-none",
    );
    const [box, arrow] = Array.from(popover.children);
    expect(box).toHaveTextContent("Tip text");
    expect(box).toHaveClass(
      "max-w-3xs",
      "bg-brand",
      "p-2",
      "text-center",
      "font-serif",
      "text-sm",
      "font-normal",
      "text-on-brand",
    );
    expect(box!.className).not.toMatch(/rounded/);
    expect(arrow).toHaveAttribute("aria-hidden", "true");
    expect(arrow).toHaveClass("text-brand");
    const svg = arrow!.querySelector("svg")!;
    expect(svg).toHaveAttribute("width", "10");
    expect(svg).toHaveAttribute("height", "5");
    expect(svg.querySelector("path")).toHaveAttribute("fill", "currentColor");
  });

  it("uses theme utilities only, never arbitrary values", () => {
    const { container } = render(<Tooltip content="Tip">Word</Tooltip>);
    for (const element of container.querySelectorAll("*")) expect(arbitraryValues(element)).toEqual([]);
  });

  it("className is appended to the trigger's classes as is, after the Tooltip's own", () => {
    const { unmount } = render(<Tooltip content="Tip">Word</Tooltip>);
    const own = trigger("Word").getAttribute("class")!;
    unmount();
    render(
      <Tooltip content="Tip" className="text-red-500">
        Word
      </Tooltip>,
    );
    expect(trigger("Word").getAttribute("class")).toBe(`${own} text-red-500`);
  });

  it("opens on hover, with the trigger described by the tip, and closes 150ms after the pointer leaves", async () => {
    vi.useFakeTimers();
    render(<Tooltip content="Tip text">Svelte</Tooltip>);
    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    expect(tip()).toHaveTextContent("Tip text");
    expect(tip()).toHaveAttribute("role", "tooltip");
    expect(trigger()).toHaveAttribute("aria-describedby", tip()!.id);
    expect(trigger()).toHaveAttribute("data-open", "");
    fireEvent.pointerLeave(trigger(), { pointerType: "mouse" });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(tip()).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(60);
    });
    expect(tip()).toBeNull();
    expect(trigger()).not.toHaveAttribute("aria-describedby");
  });

  it("opens on keyboard focus with a focus ring, and closes on blur", async () => {
    const user = userEvent.setup();
    render(<Tooltip content="Tip text">Svelte</Tooltip>);
    await user.tab();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute("data-focus-visible");
    expect(tip()).toHaveTextContent("Tip text");
    await user.tab();
    expect(tip()).toBeNull();
    expect(trigger()).not.toHaveAttribute("data-focus-visible");
  });

  it("closes on Escape, wherever the focus is", async () => {
    const user = userEvent.setup();
    render(<Tooltip content="Tip text">Svelte</Tooltip>);
    await user.tab();
    expect(tip()).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(tip()).toBeNull();
  });

  it("a mouse click doesn't leave a focus ring", async () => {
    const user = userEvent.setup();
    render(<Tooltip content="Tip text">Svelte</Tooltip>);
    await user.click(trigger());
    expect(trigger()).not.toHaveAttribute("data-focus-visible");
  });

  describe("on a touch screen", () => {
    it("a tap opens the tip and leaves it open after the finger lifts", () => {
      vi.useFakeTimers();
      render(<Tooltip content="Tip text">Svelte</Tooltip>);
      fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
      expect(tip()).not.toBeNull();
      // A touch pointer leaves as the finger lifts: comp0 would close the tip 150ms later.
      fireEvent.pointerLeave(trigger(), { pointerType: "touch" });
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(tip()).not.toBeNull();
    });

    it("a tap anywhere else closes it, and a tap on the trigger or the tip does not", () => {
      render(
        <>
          <p>Elsewhere</p>
          <Tooltip content="Tip text">Svelte</Tooltip>
        </>,
      );
      fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
      fireEvent.pointerLeave(trigger(), { pointerType: "touch" });
      fireEvent.pointerDown(trigger(), { pointerType: "touch" });
      expect(tip()).not.toBeNull();
      fireEvent.pointerDown(tip()!, { pointerType: "touch" });
      expect(tip()).not.toBeNull();
      fireEvent.pointerDown(screen.getByText("Elsewhere"), { pointerType: "touch" });
      expect(tip()).toBeNull();
    });

    it("a mouse press elsewhere does not close a tip a mouse opened", () => {
      render(
        <>
          <p>Elsewhere</p>
          <Tooltip content="Tip text">Svelte</Tooltip>
        </>,
      );
      fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
      fireEvent.pointerDown(screen.getByText("Elsewhere"), { pointerType: "mouse" });
      expect(tip()).not.toBeNull();
    });

    it("after the tap-away, the same tooltip opens again on hover and closes as a mouse's does", () => {
      vi.useFakeTimers();
      render(
        <>
          <p>Elsewhere</p>
          <Tooltip content="Tip text">Svelte</Tooltip>
        </>,
      );
      fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
      fireEvent.pointerDown(screen.getByText("Elsewhere"), { pointerType: "touch" });
      expect(tip()).toBeNull();
      fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
      expect(tip()).not.toBeNull();
      fireEvent.pointerLeave(trigger(), { pointerType: "mouse" });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(tip()).toBeNull();
    });

    it("a consumer's pointer handlers still run", () => {
      const onPointerEnter = vi.fn<() => void>();
      const onPointerLeave = vi.fn<() => void>();
      render(
        <Tooltip content="Tip" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
          Svelte
        </Tooltip>,
      );
      fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
      fireEvent.pointerLeave(trigger(), { pointerType: "touch" });
      expect(onPointerEnter).toHaveBeenCalledTimes(1);
      expect(onPointerLeave).toHaveBeenCalledTimes(1);
    });
  });

  describe("open, defaultOpen and onOpenChange", () => {
    it("defaultOpen shows the tip at first", () => {
      render(
        <Tooltip content="Tip text" defaultOpen>
          Svelte
        </Tooltip>,
      );
      expect(tip()).toHaveTextContent("Tip text");
    });

    it("a controlled open decides, and onOpenChange hears each change", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn<(open: boolean) => void>();
      const { rerender } = render(
        <Tooltip content="Tip text" open={false} onOpenChange={onOpenChange}>
          Svelte
        </Tooltip>,
      );
      await user.tab();
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      // The owner didn't open it, so it stays shut.
      expect(tip()).toBeNull();
      rerender(
        <Tooltip content="Tip text" open onOpenChange={onOpenChange}>
          Svelte
        </Tooltip>,
      );
      expect(tip()).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(tip()).not.toBeNull();
    });

    it("works inside a state of the consumer's own", async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [open, setOpen] = useState(false);
        return (
          <>
            <output>{String(open)}</output>
            <Tooltip content="Tip text" open={open} onOpenChange={setOpen}>
              Svelte
            </Tooltip>
          </>
        );
      }
      render(<Controlled />);
      await user.tab();
      expect(screen.getByRole("status")).toHaveTextContent("true");
      expect(tip()).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(screen.getByRole("status")).toHaveTextContent("false");
      expect(tip()).toBeNull();
    });
  });

  // Hostile inputs

  it("two tooltips have their own ids, and opening one leaves the other shut", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="First tip">One</Tooltip>
        <Tooltip content="Second tip">Two</Tooltip>
      </>,
    );
    expect(trigger("One").id).not.toBe(trigger("Two").id);
    await user.tab();
    expect(trigger("One")).toHaveFocus();
    expect(openTips()).toHaveLength(1);
    expect(tip()).toHaveTextContent("First tip");
    expect(trigger("One")).toHaveAttribute("aria-describedby", tip()!.id);
    expect(trigger("Two")).not.toHaveAttribute("aria-describedby");
    await user.tab();
    expect(tip()).toHaveTextContent("Second tip");
    expect(openTips()).toHaveLength(1);
  });

  it("an id sets the base of the trigger's and the tip's ids", () => {
    render(
      <Tooltip id="svelte" content="Tip text" defaultOpen>
        Svelte
      </Tooltip>,
    );
    expect(trigger().id).toBe("svelte-trigger");
    expect(tip()!.id).toBe("svelte-content");
    expect(trigger()).toHaveAttribute("aria-describedby", "svelte-content");
  });

  it("empty content renders a tip with nothing in the box, and nothing breaks", async () => {
    const user = userEvent.setup();
    render(<Tooltip content="">Svelte</Tooltip>);
    await user.tab();
    expect(tip()).toHaveTextContent("");
    expect(tip()!.children).toHaveLength(2);
  });

  it("content can be elements, not only a string", async () => {
    const user = userEvent.setup();
    render(<Tooltip content={<em>Starving</em>}>Svelte</Tooltip>);
    await user.tab();
    expect(tip()!.querySelector("em")).toHaveTextContent("Starving");
  });

  it("inside a form, the trigger doesn't submit it", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(event: unknown) => void>((event) => (event as Event).preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Tooltip content="Tip text">Svelte</Tooltip>
      </form>,
    );
    await user.click(trigger());
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("other props go to the trigger: handlers, aria and data attributes", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Tooltip content="Tip" onClick={onClick} data-testid="word" aria-label="The word">
        Svelte
      </Tooltip>,
    );
    await user.click(screen.getByTestId("word"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("word")).toHaveAttribute("aria-label", "The word");
  });

  it("a consumer's onFocus and onBlur still run alongside the focus ring and the tip", async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn<() => void>();
    const onBlur = vi.fn<() => void>();
    render(
      <Tooltip content="Tip" onFocus={onFocus} onBlur={onBlur}>
        Svelte
      </Tooltip>,
    );
    await user.tab();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(trigger()).toHaveAttribute("data-focus-visible");
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
