import { defineConfig, devices } from "@playwright/test";

// Projects: `unit` (pure lib tests, no browser or server), `e2e` (Chromium,
// against the production build on port 3210), `e2e-webkit` (the same story
// tests in WebKit, the engine of iPhone Safari; the long screenshot tours are
// left out) and `perf` (Chromium 4x CPU frame times). Frame times only mean
// something with nothing else running, so `perf` waits for both story projects
// and runs alone; `npm run test:perf` runs it by itself (--no-deps).
// Screenshots go to screenshots/.
const PORT = 3210;
const unitOnly = process.argv.some((arg) => arg === "--project=unit" || arg === "unit");

export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  timeout: 60_000,
  projects: [
    { name: "unit", testDir: "tests/unit" },
    {
      name: "e2e",
      testDir: "tests/e2e",
      testIgnore: ["perf.spec.js"],
      fullyParallel: true,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${PORT}` },
    },
    {
      name: "e2e-webkit",
      testDir: "tests/e2e",
      testIgnore: ["screens.spec.js", "showcase.spec.js", "perf.spec.js"],
      fullyParallel: true,
      use: { ...devices["Desktop Safari"], baseURL: `http://localhost:${PORT}` },
    },
    {
      name: "perf",
      testDir: "tests/e2e",
      testMatch: ["perf.spec.js"],
      dependencies: ["e2e", "e2e-webkit"],
      workers: 1,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${PORT}` },
    },
  ],
  webServer: unitOnly
    ? undefined
    : {
        command: `npm run start -- --port ${PORT}`,
        url: `http://localhost:${PORT}/w/demo`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
