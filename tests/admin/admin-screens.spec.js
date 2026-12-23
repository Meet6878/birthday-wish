// Screenshots of the admin side for review (Chromium only): login, dashboard
// (empty and with wishes), every editor section, the phone preview and the
// confirm dialog, at 390 × 844 and 1440 × 900. Output: screenshots/phase4/.
import path from "node:path";
import { createWish, expect, expectNoSidewaysScroll, resetData, signIn, test, waitSaved } from "./helpers.js";

const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
const SECTIONS = ["her", "photos", "reasons", "letter", "texts", "look", "sharing", "publish"];

for (const size of SIZES) {
  const dir = path.join("screenshots", "phase4", `${size.width}x${size.height}`);
  const shot = (page, name, options = {}) => page.screenshot({ path: path.join(dir, `${name}.png`), ...options });

  test.describe(`admin screens at ${size.width}x${size.height}`, () => {
    test.use({ viewport: size });

    test("login, dashboard, editor sections, preview and dialog", async ({ page }) => {
      test.setTimeout(120_000);
      await resetData();
      await page.goto("/admin/login");
      await expect(page.locator("#login-email")).toBeVisible();
      await expectNoSidewaysScroll(page);
      await shot(page, "01-login");

      await page.fill("#login-email", "someone@example.test");
      await page.fill("#login-password", "not-the-password");
      await page.click("form button[type=submit]");
      await expect(page.locator("form [role=alert]")).toBeVisible();
      await shot(page, "02-login-wrong");

      await signIn(page);
      await expect(page.getByRole("heading", { name: "Your wishes" })).toBeVisible();
      await expectNoSidewaysScroll(page);
      await shot(page, "03-dashboard-empty");

      await createWish(page, { sample: true });
      await waitSaved(page);
      if (size.width >= 1024) {
        await expect(page.frameLocator("iframe[title='Phone preview of the wish']").locator("[data-gate]")).toBeVisible({ timeout: 20_000 });
      }
      await expectNoSidewaysScroll(page);
      await shot(page, "04-editor-top");

      for (const [i, id] of SECTIONS.entries()) {
        const section = page.locator(`section#${id}`);
        await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
        await page.waitForTimeout(150);
        await expectNoSidewaysScroll(page);
        await shot(page, `05-${i + 1}-${id}`);
        // The whole section, from a full-page capture (an element shot of a tall
        // section can come out cut off).
        const clip = await section.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left, y: r.top + window.scrollY, width: r.width, height: r.height };
        });
        await page.screenshot({ path: path.join(dir, "sections", `${i + 1}-${id}.png`), fullPage: true, clip });
      }

      // A problem shown beside its field.
      await page.locator("section#her").evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.fill("#name", "Alexandrina Victoria Seraphina Montclairs");
      await expect(page.locator("#name-error")).toBeVisible();
      await shot(page, "06-field-problem");
      await page.fill("#name", "Ananya");
      await waitSaved(page);

      // The preview: a tab on phones, beside the form on desktop, jumped to the garden.
      if (size.width < 1024) await page.getByRole("button", { name: "Preview", exact: true }).click();
      const frame = page.frameLocator("iframe[title='Phone preview of the wish']");
      await expect(frame.locator("[data-gate]")).toBeVisible({ timeout: 20_000 });
      await page.getByRole("group", { name: "Jump the preview to a scene" }).getByRole("button", { name: "Garden" }).click();
      await page.waitForTimeout(2500);
      // 0.7 of the way into the garden: the clock reads 6:2x or 6:3x, not the scene's start.
      await expect(frame.locator("[data-clock]")).toHaveText(/6:[23]\d AM/);
      // Words keep their spaces (a story built in the hidden phone tab lost them).
      await expect(frame.locator('p:has([data-word="flowers"])')).toHaveText(/^\d+ flowers, one for every year$/);
      await expectNoSidewaysScroll(page);
      await shot(page, "07-preview-garden");
      if (size.width < 1024) await page.getByRole("button", { name: "Edit", exact: true }).click();

      // Published, then the dashboard with a wish, then the delete dialog.
      await page.locator("section#publish").evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await expect(page.locator("#wish-link")).toBeVisible();
      await shot(page, "08-published");

      await page.goto("/admin");
      await createWish(page);
      await page.goto("/admin");
      await expect(page.locator("[data-wish]")).toHaveCount(2);
      await page.waitForLoadState("networkidle");
      await expectNoSidewaysScroll(page);
      await shot(page, "09-dashboard", { fullPage: true });
      await page.locator("[data-wish]").first().getByRole("button", { name: "Delete" }).click();
      await expect(page.locator("dialog[open]")).toBeVisible();
      await shot(page, "10-delete-dialog");
      await page.keyboard.press("Escape");

      await page.goto("/admin/account");
      await expect(page.locator("#current")).toBeVisible();
      await expectNoSidewaysScroll(page);
      await shot(page, "11-account");
    });
  });
}
