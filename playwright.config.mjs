import { defineConfig, devices } from "@playwright/test";

// Projects: `unit` (pure lib tests, no browser or server), `e2e` (Chromium,
// against the production build on port 3210) and `e2e-webkit` (the same story
// tests in WebKit, the engine of iPhone Safari; the long screenshot tours and
// the Chromium-only CPU test are left out). Screenshots go to screenshots/.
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
