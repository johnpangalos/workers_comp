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
    expect(root).toHaveClass("flex", "flex-col", "items-start", "gap-4");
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
    // A row 2px apart, with no track: no fill, padding or corners of its own.
    expect(own.tabList.split(" ")).toEqual(["inline-flex", "items-start", "gap-0.5"]);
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
    ["the semibold label", "font-semibold"],
    ["the tonal fill", "bg-fuchsia-100"],
    ["the tonal label", "text-fuchsia-950"],
    ["the start corners inside the group", "rounded-s-lg"],
    ["the end corners inside the group", "rounded-e-lg"],
    ["the pill start corners when first", "first:rounded-s-pill-sm"],
    ["the pill end corners when last", "last:rounded-e-pill-sm"],
    ["the tight start corners right after the selected tab", "[[data-selected]+&]:rounded-s-sm"],
    ["the tight end corners right before the selected tab", "has-[+[data-selected]]:rounded-e-sm"],
    ["the horizontal padding", "px-4"],
    ["the vertical padding", "py-2.5"],
    ["the 14px label", "text-sm"],
    [
      "the hover fill, only while unselected and enabled",
      "not-data-disabled:not-data-selected:data-hovered:bg-fuchsia-200",
    ],
    ["the hover's 150ms", "not-data-disabled:not-data-selected:data-hovered:duration-150"],
    ["the hover's curve", "not-data-disabled:not-data-selected:data-hovered:ease-in-out"],
    ["the selected start corners", "data-selected:rounded-s-pill-sm"],
    ["the selected end corners", "data-selected:rounded-e-pill-sm"],
    ["the selected fill", "data-selected:bg-fuchsia-700"],
    ["the selected label", "data-selected:text-white"],
    ["the disabled fill", "data-disabled:bg-gray-100"],
    ["the disabled label", "data-disabled:text-gray-400"],
    ["the selected disabled fill", "data-selected:data-disabled:bg-gray-100"],
    ["the selected disabled label", "data-selected:data-disabled:text-gray-400"],
    ["the focus ring", "data-focus-visible:outline-2"],
    ["the focus ring offset", "data-focus-visible:outline-offset-2"],
    ["the focus ring colour", "data-focus-visible:outline-fuchsia-600"],
    ["the focus ring style", "data-focus-visible:outline-solid"],
    ["no outline otherwise", "outline-none"],
    ["the colours and corners transitioned", "transition-colors-radius"],
    ["the spring's 400ms", "duration-400"],
    ["the spring", "ease-spring"],
    ["no motion when reduced", "motion-reduce:transition-none"],
  ])("the rendered tab has %s", (_, expected) => {
    render(<Example defaultValue="overview" />);
    expect(tab("Activity")).toHaveClass(expected);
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

  it("the tabs are the tablist's only children, siblings in order, so first, last and the neighbour rules see them", () => {
    render(<Example defaultValue="activity" />);
    const list = screen.getByRole("tablist");
    expect([...list.children]).toEqual([tab("Overview"), tab("Activity"), tab("Settings")]);
    // The neighbour selectors find the selected tab as a sibling.
    expect(tab("Overview").nextElementSibling).toHaveAttribute("data-selected", "");
    expect(tab("Settings").previousElementSibling).toHaveAttribute("data-selected", "");
  });

  it("data-selected moves with the selection, by click and by arrow keys, so the neighbours follow", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="overview" />);
    await user.click(tab("Activity"));
    expect(screen.getByRole("tablist").querySelectorAll("[data-selected]")).toEqual(
      expect.objectContaining({ length: 1 }),
    );
    expect(tab("Activity")).toHaveAttribute("data-selected", "");
    expect(tab("Overview")).not.toHaveAttribute("data-selected");
    await user.keyboard("{ArrowLeft}");
    expect(tab("Overview")).toHaveAttribute("data-selected", "");
    expect(tab("Activity")).not.toHaveAttribute("data-selected");
  });

  it("a defaultValue matching no tab leaves no tab data-selected, so no corner tightens", () => {
    render(<Example defaultValue="missing" />);
    expect(screen.getByRole("tablist").querySelector("[data-selected]")).toBeNull();
  });

  it("position and neighbor are not props: the same classes render wherever a tab sits", () => {
    render(<Example defaultValue="activity" />);
    const classes = ["Overview", "Activity", "Settings"].map((name) => tab(name).getAttribute("class"));
    expect(new Set(classes).size).toBe(1);
  });

  it("a consumer's rounded-none comes after every corner class, on a neighbour and on the selected tab", () => {
    render(
      <Tabs defaultValue="b">
        <TabList>
          <Tab value="a" className="rounded-none">
            A
          </Tab>
          <Tab value="b" className="rounded-none">
            B
          </Tab>
        </TabList>
      </Tabs>,
    );
    for (const name of ["A", "B"]) {
      const classes = tab(name).getAttribute("class")!.split(" ");
      expect(classes.at(-1)).toBe("rounded-none");
      expect(classes.slice(0, -1)).not.toContain("rounded-none");
    }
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
    ["the 24px padding", "p-6"],
    ["the 14px text", "text-sm"],
    ["the regular weight", "font-normal"],
    ["the grey text", "text-gray-700"],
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
      // An arbitrary value is `w-[137px]` or `text-[#…]`: brackets in the utility itself. Brackets
      // in a variant (`data-[…]:`, `has-[…]:`, `[[data-selected]+&]:`) are selectors, not values.
      const utility = (name: string) => name.replace(/^(?:(?:[^:[]|\[[^\]]*\]+)*:)*/, "");
      expect(classes.map(utility).filter((name) => name.includes("["))).toEqual([]);
      expect(utility("hover:w-[137px]")).toBe("w-[137px]");
      expect(utility("[[data-selected]+&]:rounded-s-sm")).toBe("rounded-s-sm");
    },
  );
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
