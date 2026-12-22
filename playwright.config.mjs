import { defineConfig, devices } from "@playwright/test";

// Two projects: `unit` (pure lib tests, no browser or server) and `e2e`
// (against the production build on port 3210). Screenshots go to screenshots/.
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
