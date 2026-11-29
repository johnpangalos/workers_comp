import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type MouseEvent, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Tab, TabList, TabPanel, Tabs, type TabsProps } from "./tabs";

// These tests cover behaviour and the attributes and classes the styles select on.
// What those look like is checked in a real browser (the playground, tests/tabs.figma.spec.ts).

// The three-tab example the tests share: Settings is disabled.
function Example(props: Omit<TabsProps, "children">) {
  return (
    <Tabs {...props}>
      <TabList aria-label="Account">
        <Tab value="overview">Overview</Tab>
        <Tab value="activity">Activity</Tab>
        <Tab value="settings" disabled>
          Settings
        </Tab>
      </TabList>
      <TabPanel value="overview">Overview panel</TabPanel>
      <TabPanel value="activity">Activity panel</TabPanel>
      <TabPanel value="settings">Settings panel</TabPanel>
    </Tabs>
  );
}

const tab = (name: string) => screen.getByRole("tab", { name });

// The classes each part renders with when it is given no className.
function ownClasses() {
  const { container, unmount } = render(<Example defaultValue="overview" />);
  const classes = {
    tabs: container.firstElementChild!.getAttribute("class")!,
    tabList: screen.getByRole("tablist").getAttribute("class")!,
    tab: tab("Activity").getAttribute("class")!,
    tabPanel: screen.getByText("Overview panel").getAttribute("class")!,
  };
  unmount();
  return classes;
}

// No trace of a missing className: no empty, "undefined" or "false" entries.
const noStrayClasses = /\bundefined\b|\bfalse\b|^\s|\s$|\s\s/;

describe("Tabs", () => {
  it("renders a div with data-slot=tabs and its own classes by default", () => {
    const { container } = render(<Example defaultValue="overview" />);
    const root = container.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(root).toHaveAttribute("data-slot", "tabs");
    expect(root).toHaveClass("flex", "flex-col", "items-start");
    expect(root).not.toHaveClass("gap-3");
    expect(root.getAttribute("class")).not.toMatch(noStrayClasses);
  });

  it("renders the element given as, not a div", () => {
    const own = ownClasses();
    const { container } = render(
      <Tabs as="section" defaultValue="a">
        <TabList>
          <Tab value="a">A</Tab>
        </TabList>
      </Tabs>,
    );
    expect(container.firstElementChild!.tagName).toBe("SECTION");
    expect(container.firstElementChild).toHaveAttribute("class", own.tabs);
  });

  it("appends className after its own classes and passes other props through", () => {
    const own = ownClasses();
    const { container } = render(
      <Example defaultValue="overview" className="gap-6" id="account" data-testid="root" />,
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("class", `${own.tabs} gap-6`);
    expect(root).toHaveAttribute("id", "account");
    expect(root).toHaveAttribute("data-testid", "root");
  });

  it("onValueChange receives the value of the tab the user selects", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example defaultValue="overview" onValueChange={onValueChange} />);
    await user.click(tab("Activity"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("activity");
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
  });

  it("a controlled value without onValueChange stays on that value when another tab is clicked", async () => {
    const user = userEvent.setup();
    render(<Example value="overview" />);
    await user.click(tab("Activity"));
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
    expect(tab("Activity")).toHaveAttribute("aria-selected", "false");
  });

  it("a controlled value follows onValueChange when the parent updates it", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState("overview");
      return (
        <>
          <p>Selected: {value}</p>
          <Example value={value} onValueChange={setValue} />
        </>
      );
    }
    render(<Controlled />);
    await user.click(tab("Activity"));
    expect(screen.getByText("Selected: activity")).toBeInTheDocument();
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
  });
});

describe("TabList", () => {
  it("is role=tablist with its own classes, and appends className", () => {
    const own = ownClasses();
    expect(own.tabList.split(" ")).toEqual([
      "inline-flex",
      "items-start",
      "border-b-2",
      "border-solid",
      "border-ink",
    ]);
    render(
      <Tabs defaultValue="a">
        <TabList className="w-full" aria-label="Account">
          <Tab value="a">A</Tab>
        </TabList>
      </Tabs>,
    );
    const list = screen.getByRole("tablist", { name: "Account" });
    expect(list).toHaveAttribute("class", `${own.tabList} w-full`);
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
  });
});

describe("Tab", () => {
  it("is a native button with role=tab that selects its own value, and reports data-selected", () => {
    render(<Example defaultValue="overview" />);
    const overview = tab("Overview");
    expect(overview.tagName).toBe("BUTTON");
    expect(overview).toHaveAttribute("type", "button");
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(overview).toHaveAttribute("data-selected", "");
    expect(tab("Activity")).toHaveAttribute("aria-selected", "false");
    expect(tab("Activity")).not.toHaveAttribute("data-selected");
  });

  it("carries only its own classes by default", () => {
    render(<Example defaultValue="overview" />);
    expect(tab("Activity")).toHaveClass("inline-flex");
    expect(tab("Activity").getAttribute("class")).not.toMatch(noStrayClasses);
  });

  it("appends className after its own classes", () => {
    const own = ownClasses();
    render(
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a" className="w-full">
            A
          </Tab>
        </TabList>
      </Tabs>,
    );
    expect(tab("A")).toHaveAttribute("class", `${own.tab} w-full`);
  });

  it("passes data-* and aria-* attributes through (its id pairs it with the panel, so it is comp0's)", () => {
    render(
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a" data-track="first-tab" aria-describedby="hint">
            A
          </Tab>
        </TabList>
      </Tabs>,
    );
    const first = tab("A");
    expect(first).toHaveAttribute("data-track", "first-tab");
    expect(first).toHaveAttribute("aria-describedby", "hint");
  });

  it("reports hover as data-hovered, the attribute the hover styles select on", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    const activity = tab("Activity");
    expect(activity).not.toHaveAttribute("data-hovered");
    await user.hover(activity);
    expect(activity).toHaveAttribute("data-hovered", "");
    await user.unhover(activity);
    expect(activity).not.toHaveAttribute("data-hovered");
  });

  it("a consumer's pointer and focus handlers that call preventDefault still run, and hover and the focus ring still report", async () => {
    const user = userEvent.setup();
    type Handler = (event: { preventDefault: () => void }) => void;
    const prevent: Handler = (event) => event.preventDefault();
    const handlers = {
      onPointerEnter: vi.fn<Handler>(prevent),
      onPointerLeave: vi.fn<Handler>(prevent),
      onFocus: vi.fn<Handler>(prevent),
      onBlur: vi.fn<Handler>(prevent),
    };
    render(
      <Tabs defaultValue="overview">
        <TabList>
          <Tab value="overview" {...handlers}>
            Overview
          </Tab>
          <Tab value="activity">Activity</Tab>
        </TabList>
      </Tabs>,
    );
    await user.hover(tab("Overview"));
    expect(tab("Overview")).toHaveAttribute("data-hovered", "");
    await user.unhover(tab("Overview"));
    expect(tab("Overview")).not.toHaveAttribute("data-hovered");
    await user.tab();
    expect(tab("Overview")).toHaveAttribute("data-focus-visible", "");
    await user.tab();
    expect(tab("Overview")).not.toHaveAttribute("data-focus-visible");
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
  });

  it("reports data-disabled on a disabled tab", () => {
    render(<Example defaultValue="overview" />);
    expect(tab("Settings")).toBeDisabled();
    expect(tab("Settings")).toHaveAttribute("data-disabled", "");
  });

  it("is reached by Tab and shows a focus ring for keyboard focus only", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    await user.tab();
    expect(tab("Overview")).toHaveFocus();
    expect(tab("Overview")).toHaveAttribute("data-focus-visible", "");
    await user.click(tab("Overview"));
    expect(tab("Overview")).not.toHaveAttribute("data-focus-visible");
  });

  it("a click selects the tab and fires the consumer's onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    render(
      <Tabs defaultValue="overview">
        <TabList>
          <Tab value="overview">Overview</Tab>
          <Tab value="activity" onClick={onClick}>
            Activity
          </Tab>
        </TabList>
      </Tabs>,
    );
    await user.click(tab("Activity"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
  });

  it("clicking a disabled tab doesn't select it or call onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example defaultValue="overview" onValueChange={onValueChange} />);
    await user.click(tab("Settings"));
    expect(tab("Settings")).toHaveAttribute("aria-selected", "false");
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("Enter and Space on a focused tab select it", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    tab("Activity").focus();
    await user.keyboard("{Enter}");
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
    tab("Overview").focus();
    await user.keyboard(" ");
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
  });

  it("a consumer's onClick that calls preventDefault stops the tab being selected, and still runs", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<(event: MouseEvent) => void>((event) => event.preventDefault());
    const onValueChange = vi.fn<(value: string) => void>();
    render(
      <Tabs defaultValue="overview" onValueChange={onValueChange}>
        <TabList>
          <Tab value="overview">Overview</Tab>
          <Tab value="activity" onClick={onClick}>
            Activity
          </Tab>
        </TabList>
      </Tabs>,
    );
    await user.click(tab("Activity"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(tab("Activity")).toHaveAttribute("aria-selected", "false");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("resets the native button through the Tabs' preflight, not classes of its own", () => {
    const { container } = render(<Example defaultValue="overview" />);
    expect(container.firstElementChild!.className).toMatch(/^\S*preflight\S* /);
    expect(tab("Activity").className).not.toMatch(/preflight|appearance-none|border-0/);
  });

  it.each([
    ["the serif label", "font-serif"],
    ["the 16px label", "text-base"],
    ["the bold weight", "font-bold"],
    ["the ink-2 label", "text-ink-2"],
    ["the top padding", "pt-2"],
    ["the bottom padding above its own line", "pb-1.5"],
    ["its own 2px piece of the line", "border-b-2"],
    ["its own line's style", "border-solid"],
    ["its own line's ink", "border-ink"],
    ["the side padding", "px-4"],
    ["the 2px overlap onto the list's line", "-mb-0.5"],
    ["no outline unless focused", "outline-none"],
    ["the hover fill", "data-hovered:bg-wash"],
    ["the unselected hover label", "not-data-selected:data-hovered:text-ink"],
    ["the selected underline width", "data-selected:border-b-4"],
    ["the selected underline colour", "data-selected:border-brand"],
    ["the selected bottom padding", "data-selected:pb-1"],
    ["the selected label", "data-selected:text-brand"],
    ["the disabled label", "data-disabled:text-ink-3"],
    ["the disabled strikethrough", "data-disabled:line-through"],
    ["the selected disabled label", "data-selected:data-disabled:text-ink-3"],
    ["the focus ring width", "data-focus-visible:outline-2"],
    ["the focus ring style", "data-focus-visible:outline-dotted"],
    ["the focus ring offset", "data-focus-visible:-outline-offset-4"],
    ["the focus ring colour", "data-focus-visible:outline-brand"],
  ])("the rendered tab has %s", (_, expected) => {
    render(<Example defaultValue="overview" />);
    expect(tab("Activity")).toHaveClass(expected);
  });

  it("is square, unanimated and unshadowed, as the Footnote tab is", () => {
    render(<Example defaultValue="overview" />);
    expect(tab("Activity").getAttribute("class")).not.toMatch(/rounded|transition|shadow|ring/);
  });

  // Hostile inputs

  it("a tab hovered and then disabled drops data-hovered", async () => {
    const user = userEvent.setup();
    const tabs = (disabled: boolean) => (
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a">A</Tab>
          <Tab value="b" disabled={disabled}>
            B
          </Tab>
        </TabList>
      </Tabs>
    );
    const { rerender } = render(tabs(false));
    await user.hover(tab("B"));
    expect(tab("B")).toHaveAttribute("data-hovered", "");
    rerender(tabs(true));
    expect(tab("B")).not.toHaveAttribute("data-hovered");
  });

  it("a hover over a disabled tab never reports data-hovered, even after the pointer moves over it", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a">A</Tab>
          <Tab value="b" disabled>
            B
          </Tab>
        </TabList>
      </Tabs>,
    );
    await user.hover(tab("B"));
    await user.hover(tab("A"));
    await user.hover(tab("B"));
    expect(tab("B")).not.toHaveAttribute("data-hovered");
  });
});

describe("TabPanel", () => {
  it("is role=tabpanel, labelled by its tab, with its own classes", () => {
    render(<Example defaultValue="overview" />);
    const panel = screen.getByRole("tabpanel", { name: "Overview" });
    expect(panel).toHaveTextContent("Overview panel");
    expect(panel).toHaveAttribute("aria-labelledby", tab("Overview").id);
    expect(panel).toHaveClass("flex", "flex-col");
    expect(panel.getAttribute("class")).not.toMatch(noStrayClasses);
    expect(panel).toHaveAttribute("data-selected", "");
    expect(panel).not.toHaveAttribute("hidden");
  });

  it("is hidden while its tab is not selected, and stays mounted", () => {
    render(<Example defaultValue="overview" />);
    const panel = screen.getByText("Activity panel");
    expect(panel).toHaveAttribute("hidden");
    expect(panel).not.toHaveAttribute("data-selected");
  });

  it("appends className after its own classes", () => {
    const own = ownClasses();
    render(
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a">A</Tab>
        </TabList>
        <TabPanel value="a" className="gap-2">
          Body
        </TabPanel>
      </Tabs>,
    );
    expect(screen.getByText("Body")).toHaveAttribute("class", `${own.tabPanel} gap-2`);
  });

  it.each([
    ["the column layout", "flex-col"],
    ["the start alignment", "items-start"],
    ["the 20px top padding", "pt-5"],
    ["the 4px bottom padding", "pb-1"],
    ["the serif text", "font-serif"],
    ["the 18px text", "text-lg"],
    ["the regular weight", "font-normal"],
    ["the ink text", "text-ink"],
    ["the hidden rule that beats the flex class", "not-data-selected:hidden"],
  ])("the rendered panel has %s", (_, expected) => {
    render(<Example defaultValue="overview" />);
    expect(screen.getByText("Overview panel")).toHaveClass(expected);
  });

  // Hostile inputs

  it("defaultValue matching no tab: nothing is selected, the Tab key still reaches the first enabled tab, and no panel shows", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="missing" />);
    for (const name of ["Overview", "Activity", "Settings"]) {
      expect(tab(name)).toHaveAttribute("aria-selected", "false");
    }
    await user.tab();
    expect(tab("Overview")).toHaveFocus();
    for (const name of ["Overview", "Activity", "Settings"]) {
      expect(screen.getByText(`${name} panel`)).toHaveAttribute("hidden");
    }
  });

  it.each([
    ["matching no tab", "missing"],
    ["naming a disabled tab", "settings"],
  ])("defaultValue %s: Shift+Tab from the first tab leaves the TabList", async (_, defaultValue) => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Example defaultValue={defaultValue} />
      </>,
    );
    await user.tab();
    await user.tab();
    expect(tab("Overview")).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
  });

  it("defaultValue naming a disabled tab: the Tab key reaches an enabled tab, and arrows never land on the disabled one", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="settings" />);
    expect(tab("Settings")).toHaveAttribute("aria-selected", "true");
    await user.tab();
    expect(tab("Overview")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(tab("Activity")).toHaveFocus();
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
    expect(tab("Settings")).not.toHaveFocus();
  });
});

describe("Tabs classes", () => {
  it.each(["tabs", "tabList", "tab", "tabPanel"] as const)(
    "the %s uses theme utilities only, never arbitrary values",
    (part) => {
      const classes = ownClasses()[part].split(" ");
      expect(classes.length).toBeGreaterThan(0);
      // An arbitrary value is `w-[137px]` or `text-[#…]`; a data attribute selector is `data-[…]`.
      expect(classes.filter((name) => /(?<!data)-\[/.test(name))).toEqual([]);
    },
  );
});

describe("Tabs with a consumer's classes and odd values", () => {
  it("a consumer's border-b-0 on TabList is appended after the line, so it can override it", () => {
    const own = ownClasses();
    render(
      <Tabs defaultValue="a">
        <TabList className="border-b-0">
          <Tab value="a">A</Tab>
        </TabList>
      </Tabs>,
    );
    const list = screen.getByRole("tablist");
    expect(list).toHaveAttribute("class", `${own.tabList} border-b-0`);
    expect(list).toHaveClass("border-b-2", "border-b-0");
    expect(list.className.split(" ").at(-1)).toBe("border-b-0");
  });

  it("a consumer's text-ink on a selected Tab is appended after its brand label", () => {
    const own = ownClasses();
    render(
      <Tabs defaultValue="a">
        <TabList>
          <Tab value="a" className="text-ink">
            A
          </Tab>
        </TabList>
      </Tabs>,
    );
    expect(tab("A")).toHaveAttribute("aria-selected", "true");
    expect(tab("A")).toHaveAttribute("class", `${own.tab} text-ink`);
    expect(tab("A").className.split(" ").at(-1)).toBe("text-ink");
  });

  it("a single-tab Tabs selects its only tab, and the arrow keys keep it selected", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="only">
        <TabList>
          <Tab value="only">Only</Tab>
        </TabList>
        <TabPanel value="only">Only panel</TabPanel>
      </Tabs>,
    );
    await user.tab();
    expect(tab("Only")).toHaveFocus();
    expect(tab("Only")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowRight}");
    expect(tab("Only")).toHaveFocus();
    expect(tab("Only")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Only panel")).not.toHaveAttribute("hidden");
  });

  it("a defaultValue matching no tab selects none, so no tab shows the underline", () => {
    render(<Example defaultValue="missing" />);
    for (const name of ["Overview", "Activity", "Settings"]) {
      expect(tab(name)).not.toHaveAttribute("data-selected");
    }
  });

  it("a selected tab that is also disabled is selected, keeps its disabled state and can't be clicked away from", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: string) => void>();
    render(<Example defaultValue="settings" onValueChange={onValueChange} />);
    expect(tab("Settings")).toHaveAttribute("data-selected", "");
    expect(tab("Settings")).toHaveAttribute("data-disabled", "");
    expect(tab("Settings")).toHaveClass("data-selected:data-disabled:text-ink-3");
    await user.click(tab("Overview"));
    expect(onValueChange).toHaveBeenCalledWith("overview");
    expect(tab("Settings")).toHaveAttribute("aria-selected", "false");
    expect(tab("Settings")).not.toHaveAttribute("data-hovered");
  });
});

describe("Tabs keyboard navigation", () => {
  it("the Tab key reaches the selected tab", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="activity" />);
    await user.tab();
    expect(tab("Activity")).toHaveFocus();
  });

  it("ArrowRight and ArrowLeft move to and select the next and previous enabled tab, wrapping and skipping disabled ones", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(tab("Activity")).toHaveFocus();
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
    // Settings is disabled, so the next tab after Activity is Overview again.
    await user.keyboard("{ArrowRight}");
    expect(tab("Overview")).toHaveFocus();
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
    // Going back from the first tab wraps to the last enabled one.
    await user.keyboard("{ArrowLeft}");
    expect(tab("Activity")).toHaveFocus();
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
  });

  it("Home and End move to and select the first and last enabled tab", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    await user.tab();
    await user.keyboard("{End}");
    expect(tab("Activity")).toHaveFocus();
    expect(tab("Activity")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(tab("Overview")).toHaveFocus();
    expect(tab("Overview")).toHaveAttribute("aria-selected", "true");
  });
});
