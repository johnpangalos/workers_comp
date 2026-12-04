import { defineConfig, devices } from "@playwright/test";

// Renders playground pages in Chromium and compares the values they are drawn with against
// Figma's (see figma/ and tests/figma.ts).

// The playground's production build, as Cloudflare deploys it, served by `vite preview`. Each test
// loads its page in a fresh browser context: from the dev server that was 47 requests and about
// 10 MB of unbundled modules, from one Node process for every worker; from the build it is 18
// requests and under 1 MB. On the macOS runner the build took half the time or less.
const url = "http://localhost:4173";

// The macOS runner has 3 cores, so Playwright's default, half of them, is 1 worker. CI runs 150%
// of the cores, 4 workers there, which beat 3, 5 and 6; anywhere else Playwright's default stays.
let workers: string | undefined;
if (process.env.CI) workers = "150%";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: url,
    deviceScaleFactor: 1,
  },
  projects: [
    { name: "with preflight" },
    // The Figma specs, and the native-controls spec, with Tailwind's preflight taken out of the page
    // (tests/figma.ts, waitForInter), as an app without Tailwind draws the components. Only these
    // measure components: the overrides and motion specs don't measure against Figma, and motion
    // checks a transition that preflight doesn't touch.
    {
      name: "without preflight",
      testMatch: ["*.figma.spec.ts", "*.native-controls.spec.ts"],
      testIgnore: "figma-lint.spec.ts",
    },
  ],
  // Built fresh every run, so a run measures the current source. It never measures a server it
  // didn't start (an old build, or `pnpm playground`): with one already on the port, it fails.
  webServer: {
    command: "pnpm build && pnpm preview --port 4173 --strictPort",
    url,
    reuseExistingServer: false,
  },
});
