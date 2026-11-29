import { Tab, TabList, TabPanel, Tabs } from "@workers-comp/ui";

// The page the Figma comparison drives (tests/tabs.figma.spec.ts and tabs-dark.figma.spec.ts): every
// Tab variant, a TabList, a TabPanel and a whole Tabs on paper in the light mode, then the Tabs frame
// in the dark mode (Figma's "Tabs (dark)"). Each wrapper hugs its content, as in Figma.
export default function Figma() {
  return (
    <>
      <div data-theme="light" className="flex w-fit flex-col items-start gap-6 bg-paper p-8">
        <div data-figma-tab="false-default">
          <Tabs defaultValue="none">
            <TabList>
              <Tab value="tab">tab</Tab>
            </TabList>
          </Tabs>
        </div>
        <div data-figma-tab="false-hover">
          <Tabs defaultValue="none">
            <TabList>
              <Tab value="tab">tab</Tab>
            </TabList>
          </Tabs>
        </div>
        <div data-figma-tab="false-disabled">
          <Tabs defaultValue="none">
            <TabList>
              <Tab value="tab" disabled>
                tab
              </Tab>
            </TabList>
          </Tabs>
        </div>
        <div data-figma-tab="true-default">
          <Tabs defaultValue="tab">
            <TabList>
              <Tab value="tab">tab</Tab>
            </TabList>
          </Tabs>
        </div>
        <div data-figma-tab="true-focus">
          <Tabs defaultValue="tab">
            <TabList>
              <Tab value="tab">tab</Tab>
            </TabList>
          </Tabs>
        </div>
        <div data-figma="tablist">
          <Tabs defaultValue="overview">
            <TabList>
              <Tab value="overview">overview</Tab>
              <Tab value="activity">activity</Tab>
              <Tab value="settings" disabled>
                settings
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
              <Tab value="overview">overview</Tab>
              <Tab value="activity">activity</Tab>
              <Tab value="settings" disabled>
                settings
              </Tab>
            </TabList>
            <TabPanel value="overview">Overview panel</TabPanel>
            <TabPanel value="activity">Activity panel</TabPanel>
            <TabPanel value="settings">Settings panel</TabPanel>
          </Tabs>
        </div>
      </div>

      {/* Figma's "Tabs (dark)": the same parts under data-theme="dark". Each label is a span, so the
          spec can measure its box. The states row holds the hover, focus and disabled tabs alone; a
          TabList there has no line (border-b-0), and 2px of padding keeps it as tall as its tabs'
          overlap, 40px. */}
      <div
        data-theme="dark"
        data-figma="tabs-dark"
        className="flex w-fit flex-col items-start gap-6 bg-paper p-8"
      >
        <Tabs defaultValue="overview">
          <TabList>
            <Tab value="overview">
              <span>overview</span>
            </Tab>
            <Tab value="activity">
              <span>activity</span>
            </Tab>
            <Tab value="settings" disabled>
              <span>settings</span>
            </Tab>
          </TabList>
          <TabPanel value="overview">
            <span>Overview panel</span>
          </TabPanel>
          <TabPanel value="activity">
            <span>Activity panel</span>
          </TabPanel>
          <TabPanel value="settings">
            <span>Settings panel</span>
          </TabPanel>
        </Tabs>
        <div data-figma="tabs-dark-states" className="flex items-start gap-6">
          <Tabs defaultValue="none">
            <TabList className="border-b-0 pb-0.5">
              <Tab value="tab">
                <span>tab</span>
              </Tab>
            </TabList>
          </Tabs>
          <Tabs defaultValue="tab">
            <TabList className="border-b-0 pb-0.5">
              <Tab value="tab">
                <span>tab</span>
              </Tab>
            </TabList>
          </Tabs>
          <Tabs defaultValue="none">
            <TabList className="border-b-0 pb-0.5">
              <Tab value="tab" disabled>
                <span>tab</span>
              </Tab>
            </TabList>
          </Tabs>
        </div>
      </div>
    </>
  );
}
