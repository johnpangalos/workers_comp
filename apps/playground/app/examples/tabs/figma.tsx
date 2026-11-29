import { Tab, TabList, TabPanel, Tabs } from "@workers-comp/ui";

// The page the Figma comparison drives (tests/tabs.figma.spec.ts): every Tab variant, a TabList, a
// TabPanel and a whole Tabs, on white with the Figma labels, each in a wrapper the spec can find.
// Each wrapper hugs its content, as in Figma.
//
// A Tab variant's `position` and `neighbor` aren't props: they are where the tab sits in its list
// and where the selected tab is. So each variant is a three-tab list in which they are real, and the
// tab the variant describes carries `data-figma-target`. `selected` is the index of the selected tab
// (none when no tab is), `disabled` the index of a disabled one.
const variants: { name: string; target: number; selected?: number; disabled?: number }[] = [
  { name: "Tab/selected=false, state=default, position=middle, neighbor=none", target: 1 },
  { name: "Tab/selected=false, state=default, position=middle, neighbor=before", target: 1, selected: 0 },
  { name: "Tab/selected=false, state=default, position=middle, neighbor=after", target: 1, selected: 2 },
  { name: "Tab/selected=false, state=default, position=first, neighbor=none", target: 0 },
  { name: "Tab/selected=false, state=default, position=first, neighbor=after", target: 0, selected: 1 },
  { name: "Tab/selected=false, state=default, position=last, neighbor=none", target: 2 },
  { name: "Tab/selected=false, state=default, position=last, neighbor=before", target: 2, selected: 1 },
  { name: "Tab/selected=false, state=hover, position=middle, neighbor=none", target: 1 },
  { name: "Tab/selected=false, state=disabled, position=middle, neighbor=none", target: 1, disabled: 1 },
  { name: "Tab/selected=false, state=disabled, position=last, neighbor=none", target: 2, disabled: 2 },
  { name: "Tab/selected=true, state=default, position=first, neighbor=none", target: 0, selected: 0 },
  { name: "Tab/selected=true, state=default, position=middle, neighbor=none", target: 1, selected: 1 },
  { name: "Tab/selected=true, state=default, position=last, neighbor=none", target: 2, selected: 2 },
  { name: "Tab/selected=true, state=focus, position=middle, neighbor=none", target: 1, selected: 1 },
];

export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-6 bg-white p-8">
      {variants.map(({ name, target, selected, disabled }) => (
        <div key={name} data-figma-tab={name}>
          <Tabs defaultValue={String(selected ?? "none")}>
            <TabList aria-label={name}>
              {[0, 1, 2].map((index) => (
                <Tab
                  key={index}
                  value={String(index)}
                  disabled={index === disabled}
                  data-figma-target={index === target || undefined}
                >
                  Tab
                </Tab>
              ))}
            </TabList>
          </Tabs>
        </div>
      ))}
      <div data-figma="tablist">
        <Tabs defaultValue="overview">
          <TabList>
            <Tab value="overview">Overview</Tab>
            <Tab value="activity">Activity</Tab>
            <Tab value="settings" disabled>
              Settings
            </Tab>
          </TabList>
        </Tabs>
      </div>
      <div data-figma="tabpanel">
        <Tabs defaultValue="overview">
          <TabPanel value="overview">Overview panel</TabPanel>
        </Tabs>
      </div>
      <div data-figma="tabs">
        <Tabs defaultValue="overview">
          <TabList>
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
      </div>
      {/* Cases Figma doesn't draw, which tests/tabs.figma.spec.ts checks the corners of. */}
      <div data-case="single">
        <Tabs defaultValue="none">
          <TabList aria-label="Single">
            <Tab value="only">Only</Tab>
          </TabList>
        </Tabs>
      </div>
      <div data-case="single-selected">
        <Tabs defaultValue="only">
          <TabList aria-label="Single selected">
            <Tab value="only">Only</Tab>
          </TabList>
        </Tabs>
      </div>
      <div data-case="follow">
        <Tabs defaultValue="a">
          <TabList aria-label="Follow">
            <Tab value="a">A</Tab>
            <Tab value="b">B</Tab>
            <Tab value="c" disabled>
              C
            </Tab>
            <Tab value="d">D</Tab>
          </TabList>
        </Tabs>
      </div>
      <div data-case="selected-disabled">
        <Tabs defaultValue="b">
          <TabList aria-label="Selected disabled">
            <Tab value="a">A</Tab>
            <Tab value="b" disabled>
              B
            </Tab>
            <Tab value="c">C</Tab>
          </TabList>
        </Tabs>
      </div>
      <div data-case="rounded-none">
        <Tabs defaultValue="b">
          <TabList aria-label="Rounded none">
            <Tab value="a" className="rounded-none">
              A
            </Tab>
            <Tab value="b" className="rounded-none">
              B
            </Tab>
            <Tab value="c" className="rounded-none">
              C
            </Tab>
          </TabList>
        </Tabs>
      </div>
    </div>
  );
}
