// Admin test helpers. The server is scripts/test-server.mjs: in-memory MongoDB,
// fake uploads, a test admin whose password is made fresh for each run. The
// control server (port 3212) lets tests reset and inspect that throwaway state.
import { readdirSync } from "node:fs";
import path from "node:path";
import { test, expect } from "../e2e/helpers.js";

export { test, expect };

export const ADMIN = { email: process.env.BW_TEST_ADMIN_EMAIL, password: process.env.BW_TEST_ADMIN_PASSWORD };
const CONTROL = "http://127.0.0.1:3212";

export async function control(route, method = "POST") {
  const response = await fetch(`${CONTROL}${route}`, { method });
  if (!response.ok) throw new Error(`control ${route}: ${response.status}`);
  return response.json();
}
export const resetData = () => control("/reset");
export const serverState = () => control("/state", "GET");
export const rawWish = (slug) => control(`/wish?slug=${encodeURIComponent(slug)}`, "GET");

export const nextKey = (browserName) => (browserName === "webkit" ? "Alt+Tab" : "Tab");

export async function signIn(page, { email = ADMIN.email, password = ADMIN.password, next = "/admin" } = {}) {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.fill("#login-email", email);
  await page.fill("#login-password", password);
  await Promise.all([page.waitForURL((url) => url.pathname === next, { waitUntil: "commit" }), page.click("form button[type=submit]")]);
}

/** Creates a wish from the dashboard and waits for the editor. */
export async function createWish(page, { sample = false } = {}) {
  await page.goto("/admin");
  // The list streams in after the shell: "New wish" with wishes, "Blank wish" without.
  const button = page.getByRole("button", { name: sample ? "Start from sample" : /^(New wish|Blank wish)$/ }).first();
  await Promise.all([page.waitForURL(/\/admin\/wishes\/[a-f0-9]{24}$/, { waitUntil: "commit" }), button.click()]);
  await page.waitForSelector("#name");
  return page.url().split("/").pop();
}

export async function waitSaved(page) {
  await expect(page.locator("[data-save-state]")).toHaveAttribute("data-save-state", "saved", { timeout: 15_000 });
}

export async function slugOf(page) {
  const link = await page.locator("#wish-link").inputValue();
  return link.split("/w/")[1];
}

/** The 15 demo photos (free-licence stock) as upload files. */
export function demoPhotoFiles(count = 15) {
  const dir = path.resolve("public/demo");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".jpg"))
    .sort()
    .slice(0, count)
    .map((f) => path.join(dir, f));
}

export const HEIC_FILE = path.resolve("tests/fixtures/latte.heic");

/** Waits until every upload row has finished. */
export async function waitUploads(page, count) {
  await expect(page.locator("[data-photo]")).toHaveCount(count, { timeout: 60_000 });
  await expect(page.locator("[data-upload]")).toHaveCount(0, { timeout: 60_000 });
}

/**
 * The browser itself logs "Failed to load resource: net::ERR_INTERNET_DISCONNECTED"
 * when a test cuts the network on purpose. Drop only those lines; any other
 * console error still fails the test.
 */
export function allowOfflineErrors(consoleErrors) {
  // Chromium's and WebKit's wording for a request made while offline.
  const offline = /^Failed to load resource: (net::ERR_INTERNET_DISCONNECTED|WebKit encountered an internal error|The Internet connection appears to be offline\.)$/;
  const kept = consoleErrors.filter((line) => !offline.test(line));
  consoleErrors.splice(0, consoleErrors.length, ...kept);
}

/** Fails the test if the page scrolls sideways. */
export async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "sideways overflow in px").toBeLessThanOrEqual(0);
}
