// Real-phone conditions that Playwright can stand in for (docs/PRD.md §6,
// Device): photos on slow data, in-app browsers that block the mic, keyboard
// alone, and what a screen reader finds. The address bar and rotation are in
// stability.spec.js; reduced motion in scenes.spec.js and screens.spec.js.
import { test, expect, PHONE, openStory, openGate, settle, snapshot, yFor, scrollToY, maxScroll, nextKey } from "./helpers.js";

test.use(PHONE);

const sound = (page) => page.evaluate(() => window.__midnight.sound());

test("slow photos: the gate opens at once and she can scroll on", async ({ page }) => {
  // Every photo request waits 12 s, as on a weak signal.
  let held = 0;
  await page.route(/\/_next\/image|\/demo\/[^/]+\.jpg/, async (route) => {
    held += 1;
    await new Promise((resolve) => setTimeout(resolve, 12_000));
    await route.continue().catch(() => {});
  });
  const started = Date.now();
  // Not the load event: that waits for the photos.
  await page.goto("/w/demo", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-story][data-ready="true"]', { timeout: 10_000 });
  const readyMs = Date.now() - started;
  const tapped = Date.now();
  await page.locator('[data-scene="gate"] button').click();
  await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "open", { timeout: 1000 });
  const openMs = Date.now() - tapped;
  expect((await sound(page)).started).toBe(true);
  expect(held, "photos were still on their way").toBeGreaterThan(0);
  // She can scroll into the name, and into the photo line, where a print that
  // has not arrived waits blank instead of developing an empty frame.
  await scrollToY(page, await yFor(page, "name", 0.5), { wait: 700 });
  expect((await snapshot(page)).scene).toBe("name");
  await scrollToY(page, await yFor(page, "photos", 0.2), { wait: 700 });
  expect((await snapshot(page)).scene).toBe("photos");
  const { prints } = await page.evaluate(() => window.__midnight.probe("photos"));
  expect(prints[0].state).not.toBe("ready");
  console.log(JSON.stringify({ readyMs, openMs, photosHeld: held }));
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("the page's HTML asks for no photo: photos start once the page has loaded", async ({ request }) => {
  const html = await (await request.get("/w/demo")).text();
  expect(html).toContain("<img");
  expect(html).not.toMatch(/<img[^>]+loading="eager"/);
  expect(html).not.toMatch(/<link[^>]+as="image"/);
});

// The app never reads the user agent except to keep sound playing on Apple
// touch devices; these check that nothing else depends on it, with the mic
// refused the way in-app browsers often refuse it.
const IN_APP = {
  "Instagram on iPhone":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101 (iPhone15,3; iOS 18_1; en_US; en; scale=3.00; 1290x2796; 654321)",
  "Facebook on iPhone":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0.0.38.109;FBBV/654321;FBDV/iPhone15,3;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBLC/en_US]",
  "Instagram on Android":
    "Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 Instagram 357.0.0.0.0 Android (34/14; 450dpi; 1080x2340; samsung; SM-A546E; a54x; s5e8835; en_IN; 654321)",
  "WhatsApp on Android":
    "Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 WhatsApp/2.24.25.78",
};

for (const [name, userAgent] of Object.entries(IN_APP)) {
  test.describe(name, () => {
    test.use({ userAgent, hasTouch: true });
    test(`${name}: the gate, sound after the tap, a refused mic, and the tap still blows`, async ({ page }) => {
      await page.addInitScript(() => {
        if (!navigator.mediaDevices) return;
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Blocked in this app", "NotAllowedError"));
      });
      await openStory(page);
      expect((await sound(page)).started).toBe(false);
      await page.tap('[data-scene="gate"] button');
      await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "open");
      await expect.poll(async () => (await sound(page)).context).toBe("running");
      await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 900 });
      await page.tap("[data-mic]");
      await expect(page.locator('[data-scene="candle"]')).toContainText("No mic here. Tap the flame instead.");
      await page.tap("[data-flame-button]");
      await expect.poll(async () => (await snapshot(page)).auto, { timeout: 20_000 }).toBe("done");
      expect((await snapshot(page)).scene).toBe("garden");
    });
  });
}

test("keyboard alone: open the gate, read to the end, and reach the last buttons", async ({ page, browserName }) => {
  test.setTimeout(90_000);
  await openStory(page);
  // The mute button comes first, then the gate.
  const gate = page.locator('[data-scene="gate"] button');
  for (let i = 0; i < 4 && !(await gate.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press(nextKey(browserName));
  }
  await expect(gate).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "open");
  // Page Down, one page at a time, the way a keyboard reader moves through a
  // long page: each press waits for its scroll to settle. (Presses every 40 ms
  // jam WebKit's animated key scrolling under load; a person never types that fast.)
  const bottom = await maxScroll(page);
  for (let i = 0; i < 120 && (await page.evaluate(() => scrollY)) < bottom - 2; i += 1) {
    await page.keyboard.press("PageDown");
    await page.evaluate(() => new Promise((resolve) => {
      let last = -1;
      let same = 0;
      const start = performance.now();
      const step = () => {
        same = scrollY === last ? same + 1 : 0;
        last = scrollY;
        if (same >= 4 || performance.now() - start > 1500) resolve();
        else requestAnimationFrame(step);
      };
      step();
    }));
  }
  await page.waitForTimeout(1200);
  await settle(page, 10);
  expect((await snapshot(page)).clock).toBe("6:40 AM");
  // The ending's buttons are reachable with Tab from where she is.
  const watchAgain = page.getByRole("button", { name: "Watch again" });
  for (let i = 0; i < 60 && !(await watchAgain.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press(nextKey(browserName));
  }
  await expect(watchAgain).toBeFocused();
});

test("a screen reader finds one main, labelled scenes, the name as the heading, and named controls", async ({ page }) => {
  await openStory(page);
  await openGate(page);
  await expect(page.getByRole("main")).toHaveCount(1);
  for (const label of ["Her name in stars", "The letter"]) {
    await expect(page.getByRole("region", { name: label })).toHaveCount(1);
  }
  await expect(page.getByRole("heading", { level: 1, name: "Ananya" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /mute sound/i })).toHaveCount(1);
  // Every button and link has a name; every image is either named or marked decorative.
  const unnamed = await page.evaluate(() =>
    [...document.querySelectorAll("button, a[href]")]
      .filter((el) => !el.closest("[aria-hidden='true']"))
      .filter((el) => !(el.getAttribute("aria-label") || el.textContent.trim()))
      .map((el) => el.outerHTML.slice(0, 80)),
  );
  expect(unnamed).toEqual([]);
  const unmarked = await page.evaluate(() => [...document.images].filter((img) => !img.hasAttribute("alt")).length);
  expect(unmarked).toBe(0);
  // The letter and the reasons are real text, not pictures of text.
  await expect(page.getByRole("region", { name: "The letter" })).toContainText("I hope this year is kind to you.");
});
