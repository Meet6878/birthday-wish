// Content: Hindi and a 40-character name, limits shown beside the field, the
// "use default" texts, and the unlock time (nothing in the page source before
// it, and the page opens by itself after it).
import { HINDI } from "../../src/data/demo-texts.js";
import { createWish, expect, rawWish, resetData, signIn, slugOf, test, waitSaved } from "./helpers.js";

const LONG_NAME = "Alexandrina Victoria Seraphina Montclair"; // 40 characters

test.beforeEach(async ({ page }) => {
  await resetData();
  await signIn(page);
});

test("Hindi text and a 40-character name save, publish and reach her page", async ({ page, request }) => {
  await createWish(page, { sample: true });
  await page.fill("#name", "अनन्या");
  await page.fill("#nickname", "");
  await page.locator("textarea[id^='reason-']").first().fill(HINDI.reasons[0]);
  await page.fill("#letterText", HINDI.letter);
  await waitSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("#wish-link")).toBeVisible();
  const slug = await slugOf(page);
  let html = await (await request.get(`/w/${slug}`)).text();
  expect(html).toContain(HINDI.letter.split("\n")[0]);
  expect(html).toContain(HINDI.reasons[0]);

  expect(LONG_NAME.length).toBe(40);
  await page.fill("#name", LONG_NAME);
  await expect(page.locator("#name-count")).toHaveText("40/40");
  await waitSaved(page);
  await page.getByRole("button", { name: "Update live wish" }).first().click();
  await expect(page.getByText("Live and up to date.")).toBeVisible();
  expect((await rawWish(slug)).live.name).toBe(LONG_NAME);
  html = await (await request.get(`/w/${slug}`)).text();
  expect(html).toContain(HINDI.reasons[0]);
});

test("a 41st character shows the problem beside the field and nothing is saved", async ({ page }) => {
  const id = await createWish(page);
  await page.fill("#name", "Ananya");
  await waitSaved(page);
  await page.fill("#name", `${LONG_NAME}x`);
  await expect(page.locator("#name-error")).toHaveText("Keep her name to 40 characters or fewer.");
  await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("[data-save-state]")).toHaveAttribute("data-save-state", "invalid");
  await expect(page.locator(".section-nav a[href='#her']")).toHaveAttribute("data-problem", "true");
  await page.fill("#name", LONG_NAME);
  await waitSaved(page);
  await expect(page.locator("#name-error")).toHaveCount(0);
  expect(id).toBeTruthy();
});

test("texts: defaults as placeholders, own wording, and use default", async ({ page }) => {
  await createWish(page, { sample: true });
  const field = page.locator("#text-candlePrompt");
  await expect(field).toHaveAttribute("placeholder", "Make a wish, Anu.");
  await field.fill("Blow it out, {name}!");
  await waitSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("#wish-link")).toBeVisible();
  const slug = await slugOf(page);
  expect((await rawWish(slug)).live.texts.candlePrompt).toBe("Blow it out, {name}!");
  await page.getByRole("button", { name: "Use the default candle prompt" }).click();
  await expect(field).toHaveValue("");
  await waitSaved(page);
  expect((await rawWish(slug)).content.texts.candlePrompt).toBe("");
});

/** "YYYY-MM-DD" and "HH:mm" for an instant, as a clock in Asia/Kolkata reads it. */
function kolkata(ms) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

test("unlock time: nothing of the wish in the source before it, and it opens by itself after", async ({ page, browser, browserName }) => {
  test.setTimeout(240_000);
  await createWish(page, { sample: true });
  await page.fill("#name", "Ananya Secret");
  // The next whole minute at least 40 s away, in Asia/Kolkata (the default zone).
  const unlockMs = Math.ceil((Date.now() + 40_000) / 60_000) * 60_000;
  const { date, time } = kolkata(unlockMs);
  await page.getByLabel("Keep it locked until a set time").check();
  await page.fill("#unlockDate", date);
  await page.fill("#unlockTime", time);
  await expect(page.locator("#unlockZone")).toHaveValue("Asia/Kolkata");
  await waitSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. It opens at the unlock time.")).toBeVisible();
  const slug = await slugOf(page);
  const saved = await rawWish(slug);
  expect(Date.parse(saved.live.unlockAt)).toBe(unlockMs);

  const visitor = await browser.newContext();
  const herPage = await visitor.newPage();
  const response = await herPage.goto(`/w/${slug}`);
  const source = await response.text();
  for (const secret of ["Ananya Secret", saved.live.letter.split("\n")[0], saved.live.reasons[0], saved.live.photos[0].url, "Kabir"]) {
    expect(source, `page source before unlock must not contain "${secret.slice(0, 30)}"`).not.toContain(secret);
  }
  await expect(herPage.locator("[data-locked]")).toBeVisible();
  await page.goto("/admin");
  await expect(page.locator(`[data-wish="${slug}"] .chip`)).toHaveText("Scheduled");

  if (browserName === "chromium") {
    // Leave her page open: at zero it asks the server again and the gate appears.
    await expect(herPage.locator("[data-story]")).toBeAttached({ timeout: unlockMs - Date.now() + 30_000 });
    await expect(herPage.locator("[data-locked]")).toHaveCount(0);
  }
  await visitor.close();
});
