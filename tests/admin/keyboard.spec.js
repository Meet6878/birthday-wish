// Keyboard only, no mouse: sign in, start from the sample, rename her, move a
// focal point with the arrow keys, move a photo, publish, then delete the wish
// through the confirm dialog. Every focused control must show a focus ring.
import { expect, nextKey, resetData, test, ADMIN } from "./helpers.js";

test.use({ viewport: { width: 1440, height: 900 } });

/** What has focus: its id, accessible-ish name and whether the ring shows. */
const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { id: "", name: "", tag: "", ring: false };
    const style = getComputedStyle(el);
    const name = el.getAttribute("aria-label") || el.textContent?.trim() || el.getAttribute("placeholder") || "";
    return { id: el.id, name, tag: el.tagName, ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2 };
  });

/** Presses Tab (Option+Tab in Safari) until the focus matches, and checks its ring. */
async function tabTo(page, browserName, match, max = 400) {
  const key = nextKey(browserName);
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press(key);
    const now = await focused(page);
    if (match(now)) {
      expect(now.ring, `focus ring on "${now.name || now.id}"`).toBe(true);
      return now;
    }
  }
  throw new Error("tabTo: never reached the control");
}
const byId = (id) => (f) => f.id === id;
const byName = (name) => (f) => f.name === name && f.tag === "BUTTON";
const startsWith = (text) => (f) => f.name.startsWith(text);

test("the whole admin journey works with the keyboard alone", async ({ page, browserName }) => {
  test.setTimeout(120_000);
  await resetData();
  await page.goto("/admin/login?next=%2Fadmin");
  await tabTo(page, browserName, byId("login-email"));
  await page.keyboard.type(ADMIN.email);
  await tabTo(page, browserName, byId("login-password"));
  await page.keyboard.type(ADMIN.password);
  await Promise.all([page.waitForURL((url) => url.pathname === "/admin"), page.keyboard.press("Enter")]);

  await expect(page.getByRole("heading", { name: "Your wishes" })).toBeVisible();
  await tabTo(page, browserName, byName("Start from sample"));
  await Promise.all([page.waitForURL(/\/admin\/wishes\/[a-f0-9]{24}$/), page.keyboard.press("Enter")]);
  await page.waitForSelector("#name");

  await tabTo(page, browserName, byId("name"));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Keyboard Ananya");
  await expect(page.locator("#name")).toHaveValue("Keyboard Ananya");

  const firstPhoto = await page.locator("[data-photo]").first().getAttribute("data-photo");
  const focal = await tabTo(page, browserName, startsWith("Photo 1 focal point"));
  const [x, y] = focal.name.match(/(\d+)% across, (\d+)% down/).slice(1).map(Number);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowDown");
  expect((await focused(page)).name).toContain(`${x - 10}% across, ${y + 10}% down`);

  await tabTo(page, browserName, byName("Move photo 1 down"));
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-photo]").nth(1)).toHaveAttribute("data-photo", firstPhoto);

  await tabTo(page, browserName, (f) => f.name === "Publish" && f.tag === "BUTTON");
  await expect(page.locator("[data-save-state]")).toHaveAttribute("data-save-state", "saved", { timeout: 15_000 });
  await page.keyboard.press("Enter");
  await expect(page.locator("#wish-link")).toBeVisible();
  await expect(page.getByText("Live and up to date.")).toBeVisible();

  // To the dashboard (as if typing the address), then delete through the dialog.
  await page.goto("/admin");
  await tabTo(page, browserName, byName("Delete"));
  await page.keyboard.press("Enter");
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toBeVisible();
  expect((await focused(page)).name).toBe("Keep it");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect((await focused(page)).name, "focus returns to Delete after Esc").toBe("Delete");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await tabTo(page, browserName, byName("Delete for good"), 5);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Deleted, with its photos and music.")).toBeVisible();
  await expect(page.locator("[data-wish]")).toHaveCount(0);
});
