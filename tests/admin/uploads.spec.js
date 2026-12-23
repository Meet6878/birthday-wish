// Uploads against the fake upload service: 15 photos at once, the 15 limit,
// HEIC, files that are too big or not photos, a slow, stalled or lost
// connection (with Retry), reorder, and autosave while offline.
import { allowOfflineErrors, control, createWish, demoPhotoFiles, expect, HEIC_FILE, rawWish, resetData, serverState, signIn, slugOf, test, waitSaved, waitUploads } from "./helpers.js";

const addPhotos = (page, files) => page.locator("input[type=file][multiple]").setInputFiles(files);

test.beforeEach(async ({ page }) => {
  await resetData();
  await signIn(page);
});

test("15 photos at once, saved in order; the 16th does not fit", async ({ page }) => {
  test.setTimeout(150_000);
  await createWish(page);
  await page.fill("#name", "Ananya");
  const files = demoPhotoFiles(15);
  await addPhotos(page, files.slice(0, 10));
  await waitUploads(page, 10);
  await addPhotos(page, files.slice(10, 15).concat(files.slice(0, 3)));
  await expect(page.getByText("Only 15 photos fit. 3 were left out.")).toBeVisible();
  await waitUploads(page, 15);
  await expect(page.getByText("15 of 15.", { exact: false })).toBeVisible();
  await expect(page.locator("input[type=file][multiple]")).toBeDisabled();
  await waitSaved(page);
  expect((await serverState()).media).toHaveLength(15);

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("#wish-link")).toBeVisible();
  const saved = await rawWish(await slugOf(page));
  expect(saved.live.photos).toHaveLength(15);
  expect(saved.live.photos.every((p) => p.width > 0 && p.height > 0)).toBe(true);
});

test("reorder with the buttons and by dragging", async ({ page }) => {
  await createWish(page);
  await addPhotos(page, demoPhotoFiles(3));
  await waitUploads(page, 3);
  const order = () => page.locator("[data-photo]").evaluateAll((els) => els.map((el) => el.dataset.photo));
  const start = await order();
  await page.getByRole("button", { name: "Move photo 1 down" }).click();
  // The mouse works in screen coordinates: bring the photos on screen first.
  await page.locator("[data-photo]").nth(0).evaluate((el) => el.scrollIntoView({ block: "start" }));
  expect(await order()).toEqual([start[1], start[0], start[2]]);
  // Drag the last photo's handle to the top.
  const handle = page.locator("[data-photo]").nth(2).locator(".drag-handle");
  const target = await page.locator("[data-photo]").nth(0).boundingBox();
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, target.y + 20, { steps: 12 });
  await page.mouse.up();
  expect(await order()).toEqual([start[2], start[1], start[0]]);
  await waitSaved(page);
});

test("an iPhone HEIC photo uploads and is shown as JPEG", async ({ page }) => {
  await createWish(page);
  await page.fill("#name", "Ananya");
  await addPhotos(page, [HEIC_FILE]);
  await waitUploads(page, 1);
  await waitSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("#wish-link")).toBeVisible();
  const photo = (await rawWish(await slugOf(page))).live.photos[0];
  expect(photo.url).toMatch(/\.jpg$/);
  expect(photo.width).toBeGreaterThan(0);
  await expect(page.locator("[data-photo] img")).toHaveJSProperty("complete", true);
});

test("files that are too big or not photos get a clear message", async ({ page }) => {
  await createWish(page);
  const heicHeader = Buffer.from("000000246674797068656963000000006d696631", "hex");
  const bigHeic = Buffer.concat([heicHeader, Buffer.alloc(11 * 1024 * 1024)]);
  await addPhotos(page, [{ name: "huge.heic", mimeType: "image/heic", buffer: bigHeic }]);
  await expect(page.locator("[data-upload='failed']")).toContainText("over 10 MB");
  await page.getByRole("button", { name: "OK" }).click();
  await addPhotos(page, [{ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 not a photo") }]);
  await expect(page.locator("[data-upload='failed']")).toContainText("This isn't a photo");
  await page.getByRole("button", { name: "OK" }).click();
  // An MP3 over 8 MB is refused before it uploads.
  await page.getByLabel("My own MP3").check();
  await page.locator("input[accept='audio/mpeg,.mp3']").setInputFiles({ name: "song.mp3", mimeType: "audio/mpeg", buffer: Buffer.alloc(9 * 1024 * 1024) });
  await expect(page.getByText("This MP3 is over 8 MB.", { exact: false })).toBeVisible();
  expect((await serverState()).media).toHaveLength(0);
});

test("a slow upload shows progress and finishes", async ({ page }) => {
  await createWish(page);
  // The fake service answers late (WebKit's request interception drops file bodies).
  await control("/slow-uploads?ms=2500");
  await addPhotos(page, demoPhotoFiles(1));
  await expect(page.locator("[data-upload='uploading'] [role=progressbar]")).toBeVisible();
  await waitUploads(page, 1);
  await waitSaved(page);
});

test("a lost connection fails the upload with Retry, which then works", async ({ page, consoleErrors }) => {
  await createWish(page);
  let fail = true;
  await page.route("**/api/fake-media/upload", (route) => (fail ? route.abort("internetdisconnected") : route.continue()));
  await addPhotos(page, demoPhotoFiles(1));
  await expect(page.locator("[data-upload='failed']")).toContainText("The connection dropped");
  fail = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await waitUploads(page, 1);
  await waitSaved(page);
  expect((await serverState()).media).toHaveLength(1);
  allowOfflineErrors(consoleErrors);
});

test("an upload that stalls for 30 s stops with a message and Retry works", async ({ page }) => {
  await createWish(page);
  await page.clock.install();
  let hang = true;
  let sent;
  const requested = new Promise((resolve) => (sent = resolve));
  await page.route("**/api/fake-media/upload", async (route) => {
    if (!hang) return route.continue();
    sent();
    await new Promise((resolve) => setTimeout(resolve, 60_000));
    await route.abort().catch(() => {});
  });
  await addPhotos(page, demoPhotoFiles(1));
  await expect(page.locator("[data-upload='uploading']")).toBeVisible();
  // Only once the file is on its way does the 30 s stall timer run.
  await requested;
  await page.clock.fastForward(31_000);
  await expect(page.locator("[data-upload='failed']")).toContainText("stalled");
  hang = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await waitUploads(page, 1);
});

test("offline: autosave says so, keeps the text and saves when back online", async ({ page, context, consoleErrors }) => {
  await createWish(page);
  await page.fill("#name", "Ananya");
  await waitSaved(page);
  await context.setOffline(true);
  await page.fill("#letterText", "Written on a train with no signal.");
  await expect(page.locator("[data-save-state]")).toHaveAttribute("data-save-state", /offline|error/, { timeout: 15_000 });
  await context.setOffline(false);
  await waitSaved(page);
  await page.reload();
  await expect(page.locator("#letterText")).toHaveValue("Written on a train with no signal.");
  allowOfflineErrors(consoleErrors);
});
