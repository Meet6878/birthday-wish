import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Projects: `unit` (pure lib tests, no browser or server), `e2e` (Chromium,
// against the production build on port 3210), `e2e-webkit` (the same story
// tests in WebKit, the engine of iPhone Safari; the long screenshot tours are
// left out) and `perf` (Chromium 4x CPU frame times). Frame times only mean
// something with nothing else running, so `perf` waits for both story projects
// and runs alone; `npm run test:perf` runs it by itself (--no-deps).
// `admin` and `admin-webkit` test the admin side against scripts/test-server.mjs
// on port 3211: an in-memory MongoDB and a fake upload service, so tests never
// touch the real database or Cloudinary. The test admin's password is made
// fresh for every run (workers inherit it through the environment). The two
// share one server and its data, so `admin-webkit` runs after `admin` (alone:
// --project=admin-webkit --no-deps).
// The story server on 3210 starts with every secret blanked: Next loads
// .env.local, but a variable that is already set (even empty) wins, so the
// story tests can never reach the real database or Cloudinary, and /admin there
// shows the setup message (as with no env vars at all).
// Screenshots go to screenshots/.
const PORT = 3210;
const NO_SECRETS = { MONGODB_URI: "", SESSION_SECRET: "", CLOUDINARY_CLOUD_NAME: "", CLOUDINARY_API_KEY: "", CLOUDINARY_API_SECRET: "" };
const ADMIN_PORT = 3211;
const projectArgs = process.argv.filter((arg) => arg.startsWith("--project=")).map((arg) => arg.slice(10));
const unitOnly = projectArgs.length > 0 && projectArgs.every((p) => p === "unit");
const adminOnly = projectArgs.length > 0 && projectArgs.every((p) => p.startsWith("admin"));
const wantsAdmin = projectArgs.length === 0 || projectArgs.some((p) => p.startsWith("admin"));
process.env.BW_TEST_ADMIN_EMAIL ??= "admin@example.test";
process.env.BW_TEST_ADMIN_PASSWORD ??= randomBytes(18).toString("base64url");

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
    {
      name: "admin",
      testDir: "tests/admin",
      workers: 1,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${ADMIN_PORT}` },
    },
    {
      name: "admin-webkit",
      testDir: "tests/admin",
      testIgnore: ["admin-screens.spec.js"],
      workers: 1,
      dependencies: ["admin"],
      use: { ...devices["Desktop Safari"], baseURL: `http://localhost:${ADMIN_PORT}` },
    },
  ],
  webServer: unitOnly
    ? undefined
    : [
        ...(adminOnly
          ? []
          : [
              {
                command: `npm run start -- --port ${PORT}`,
                url: `http://localhost:${PORT}/w/demo`,
                env: NO_SECRETS,
                reuseExistingServer: !process.env.CI,
                timeout: 60_000,
              },
            ]),
        ...(wantsAdmin
          ? [
              {
                command: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/test-server.mjs`,
                url: `http://localhost:${ADMIN_PORT}/`,
                env: { PORT: String(ADMIN_PORT) },
                reuseExistingServer: false,
                gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
                timeout: 120_000,
              },
            ]
          : []),
      ],
});
