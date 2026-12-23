// The whole journey: sign in, create, upload, edit, preview, publish, open as
// a visitor, edit again (not live until "Update live wish"), update live,
// unpublish, delete (the uploaded photo is gone too). At 390 and 1440 wide.
import { createWish, demoPhotoFiles, expect, expectNoSidewaysScroll, resetData, serverState, signIn, slugOf, test, waitSaved, waitUploads } from "./helpers.js";

const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };

for (const [label, viewport] of Object.entries(SIZES)) {
  test.describe(`journey on ${label}`, () => {
    test.use({ viewport, ...(label === "phone" ? { hasTouch: true } : {}) });

    test("create → publish → visit → edit → update live → unpublish → delete", async ({ page, browser }) => {
      test.setTimeout(180_000);
      await resetData();
      await signIn(page);
      await expect(page.getByRole("heading", { name: "Your first night starts here" })).toBeVisible();
      await expectNoSidewaysScroll(page);

      await createWish(page);
      await page.fill("#name", "Ananya");
      await page.fill("#nickname", "Anu");
      await page.getByLabel("Type her age").check();
      await page.fill("#ageYears", "24");
      await expect(page.getByText("She turns 24: the garden grows 24 flowers.")).toBeVisible();

      await page.locator('input[type=file][multiple]').setInputFiles(demoPhotoFiles(1));
      await waitUploads(page, 1);
      await page.locator("[data-photo] input[id$='-caption']").fill("The café where they know your order");

      await page.getByRole("button", { name: "Add a reason" }).click();
      await page.locator("textarea[id^='reason-']").last().fill("You laugh before the punchline.");
      await page.getByRole("button", { name: "Add a reason" }).click();
      await page.locator("textarea[id^='reason-']").last().fill("You save the last bite for others.");
      const firstLetter = "This is the first letter.";
      await page.fill("#letterText", firstLetter);
      await page.getByLabel("Rose").check();
      await waitSaved(page);
      await expectNoSidewaysScroll(page);

      // The phone preview shows the wish and can jump to a scene.
      if (label === "phone") await page.getByRole("button", { name: "Preview", exact: true }).click();
      const preview = page.frameLocator("iframe[title='Phone preview of the wish']");
      await expect(preview.locator("[data-story][data-ready='true']")).toBeAttached({ timeout: 20_000 });
      await page.getByRole("group", { name: "Jump the preview to a scene" }).getByRole("button", { name: "Letter" }).click();
      await expect(preview.locator("[data-story]")).toHaveAttribute("data-gate", "open");
      await expect(preview.locator("[data-scene='letter']")).toContainText("This is the first letter.");
      if (label === "phone") await page.getByRole("button", { name: "Edit", exact: true }).click();

      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await expect(page.locator("#wish-link")).toBeVisible();
      await expect(page.locator("header .chip")).toHaveText("Live");
      const slug = await slugOf(page);

      // A visitor (no session) sees the live wish.
      const visitor = await browser.newContext();
      const herPage = await visitor.newPage();
      const firstVisit = await herPage.goto(`/w/${slug}`);
      expect(await firstVisit.text()).toContain(firstLetter);
      await expect(herPage.locator("[data-story]")).toBeAttached();

      // Editing a live wish does not change her page...
      const secondLetter = "This is the second letter, written after publishing.";
      await page.fill("#letterText", secondLetter);
      await waitSaved(page);
      await expect(page.getByText("Changes not live yet. She still sees the earlier version.")).toBeVisible();
      let html = await (await herPage.goto(`/w/${slug}`)).text();
      expect(html).toContain(firstLetter);
      expect(html).not.toContain(secondLetter);

      // ...until "Update live wish".
      await page.getByRole("button", { name: "Update live wish" }).first().click();
      await expect(page.getByText("Live and up to date.")).toBeVisible();
      html = await (await herPage.goto(`/w/${slug}`)).text();
      expect(html).toContain(secondLetter);

      // The dashboard lists it as live, with the first photo.
      await page.goto("/admin");
      const card = page.locator(`[data-wish="${slug}"]`);
      await expect(card.getByRole("heading", { name: "Ananya" })).toBeVisible();
      await expect(card.locator(".chip")).toHaveText("Live");
      await expect(card.locator("img")).toBeVisible();
      await expectNoSidewaysScroll(page);

      // Unpublish: her link shows "not found".
      await card.getByRole("button", { name: "Unpublish" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Unpublish" }).click();
      await expect(card.locator(".chip")).toHaveText("Draft");
      await herPage.goto(`/w/${slug}`);
      await expect(herPage.getByRole("heading", { name: "Nothing is here" })).toBeVisible();

      // Delete: the wish and its uploaded photo are gone.
      expect((await serverState()).media).toHaveLength(1);
      await card.getByRole("button", { name: "Delete" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Delete for good" }).click();
      await expect(page.getByRole("heading", { name: "Your first night starts here" })).toBeVisible();
      expect(await serverState()).toEqual({ wishes: 0, media: [] });
      await herPage.goto(`/w/${slug}`);
      await expect(herPage.getByRole("heading", { name: "Nothing is here" })).toBeVisible();
      await visitor.close();
    });
  });
}

test("a draft link opens only for the signed-in admin", async ({ page, browser }) => {
  await resetData();
  await signIn(page);
  await createWish(page, { sample: true });
  await page.fill("#name", "Ananya Draft");
  await waitSaved(page);
  await page.goto("/admin");
  const draftSlug = await page.locator("[data-wish]").first().getAttribute("data-wish");
  await page.goto(`/w/${draftSlug}`);
  await expect(page.locator("[data-story]")).toBeAttached();
  const visitor = await browser.newContext();
  const herPage = await visitor.newPage();
  const response = await herPage.goto(`/w/${draftSlug}`);
  await expect(herPage.getByRole("heading", { name: "Nothing is here" })).toBeVisible();
  expect(await response.text()).not.toContain("Ananya Draft");
  await visitor.close();
});
