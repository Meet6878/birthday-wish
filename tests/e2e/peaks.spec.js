// Phase 2, the two peaks: gate, sound, candle into sunrise, garden, and the
// true bottom of the page. Runs in Chromium and WebKit.
import { test, expect, openStory, openGate, scrollToY, settle, snapshot, yFor, maxScroll } from "./helpers.js";

const sound = (page) => page.evaluate(() => window.__midnight.sound());
const opacity = (locator) => locator.evaluate((el) => Number(getComputedStyle(el).opacity));

test.describe("gate and sound", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("nothing plays and nothing scrolls until the tap; the tap flips, lights up and starts the music", async ({ page }) => {
    await openStory(page);
    expect((await sound(page)).started).toBe(false);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    expect((await snapshot(page)).y).toBe(0);
    expect((await snapshot(page)).clock).toBe("11:59 PM");

    const box = await page.locator('[data-scene="gate"] button').boundingBox();
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.6);
    await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "open");
    // Sparks and the warm light start at once.
    expect((await page.evaluate(() => window.__midnight.particles())).sparks).toBeGreaterThan(30);
    await expect.poll(() => opacity(page.locator("[data-gate-light]"))).toBeGreaterThan(0.5);
    const state = await sound(page);
    expect(state.started).toBe(true);
    expect(state.context).not.toBe("none");
    await page.waitForTimeout(1200);
    // The flip has landed on 12:00: the old top folded away, the new bottom in place.
    const flaps = await page.$$eval("[data-flap]", (els) => els.map((el) => getComputedStyle(el).transform));
    expect(flaps.length).toBe(4);
    expect((await snapshot(page)).clock).toBe("12:00 AM");
    await page.mouse.wheel(0, 500);
    await expect.poll(async () => (await snapshot(page)).y).toBeGreaterThan(100);
  });

  test("the big clock lands on the corner pill, which then takes over", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const pill = page.locator("[data-clock-pill]");
    expect(await opacity(pill)).toBeLessThan(0.05);
    await scrollToY(page, await yFor(page, "gate", 1), { wait: 900 });
    expect(await opacity(pill)).toBeGreaterThan(0.95);
    expect(await opacity(page.locator("[data-gate-clock]"))).toBeLessThan(0.05);
    await scrollToY(page, 0, { wait: 900 });
    expect(await opacity(pill)).toBeLessThan(0.05);
  });

  test("mute is always there, and the music pauses while the tab is hidden", async ({ page }) => {
    await openStory(page);
    const button = page.locator("[data-sound-button]");
    await expect(button).toBeVisible();
    await openGate(page);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    expect((await sound(page)).muted).toBe(true);
    await button.click();
    expect((await sound(page)).muted).toBe(false);

    const setHidden = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await expect.poll(async () => (await sound(page)).context).toBe("suspended");
    expect((await page.evaluate(() => window.__midnight.particles())).running).toBe(false);
    await setHidden(false);
    await expect.poll(async () => (await sound(page)).context).toBe("running");
    // The mute button stays visible on every sky.
    for (const [scene, local] of [["candle", 0.55], ["garden", 1]]) {
      await scrollToY(page, await yFor(page, scene, local), { wait: 300 });
      await expect(button).toBeVisible();
    }
  });
});

test.describe("candle into sunrise", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a tap snuffs the flame, holds one second of darkness and quiet, then scrolls into the garden", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 800 });
    await page.locator("[data-flame-button]").click();
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 5000 }).toBe("dark");
    const dark = await snapshot(page);
    expect(dark.text).toBe("none");
    expect(dark.local).toBeGreaterThan(0.5);
    expect(dark.local).toBeLessThan(0.58);
    // The scrub catches up within the hold: real darkness, near silence, no clock.
    await expect.poll(() => opacity(page.locator("[data-darkness]")), { timeout: 700 }).toBeGreaterThan(0.9);
    expect((await sound(page)).level).toBeLessThan(0.2);
    await expect.poll(() => opacity(page.locator(".story-clock")), { timeout: 700 }).toBeLessThan(0.01);
    await page.waitForTimeout(300);
    expect((await snapshot(page)).y).toBe(dark.y); // nothing moves in the dark
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 4000 }).toBe("sunrise");
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 10_000 }).toBe("done");
    const end = await snapshot(page);
    expect(end.scene).toBe("garden");
    expect(Math.abs(end.y - (await yFor(page, "garden", 0)))).toBeLessThanOrEqual(1);
    expect(end.text).toBe("dark");
  });

  test("any touch during the auto-scroll hands control back at once", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 800 });
    await page.locator("[data-flame-button]").click();
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 8000 }).toBe("sunrise");
    await page.waitForTimeout(1500);
    await page.mouse.move(40, 700);
    await page.mouse.down();
    await page.mouse.up();
    expect((await snapshot(page)).auto).toBe("cancelled");
    const stopped = (await snapshot(page)).y;
    await page.waitForTimeout(800);
    expect((await snapshot(page)).y).toBe(stopped);
    expect(stopped).toBeLessThan(await yFor(page, "garden", 0));
  });

  test("holding the flame blows it out too", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 800 });
    const box = await page.locator("[data-flame-button]").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(800);
    await page.mouse.up();
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 5000 }).toMatch(/snuff|dark|sunrise|done/);
  });

  test("plain scrolling does the same: flame out, darkness, then dawn; scrolling back relights it", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const root = page.locator('[data-scene="candle"] [data-flame]');
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 800 });
    await expect(root).toHaveAttribute("data-flame", "lit");
    await scrollToY(page, await yFor(page, "candle", 0.54), { wait: 900 });
    await expect(root).toHaveAttribute("data-flame", "out");
    expect(await opacity(page.locator("[data-darkness]"))).toBeGreaterThan(0.85);
    await scrollToY(page, await yFor(page, "candle", 0.9), { wait: 900 });
    expect(await opacity(page.locator("[data-darkness]"))).toBeLessThan(0.05);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 900 });
    await expect(root).toHaveAttribute("data-flame", "lit");
    expect(await opacity(page.locator("[data-candle-copy]"))).toBeGreaterThan(0.95);
  });

  test("without a mic the blow button is hidden and the hint says tap", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", { configurable: true, get: () => undefined });
    });
    await openStory(page);
    await expect(page.locator("[data-mic]")).toHaveCount(0);
    await expect(page.locator('[data-scene="candle"]')).toContainText("Tap or hold the flame");
  });

  test("with a mic, it is asked for only after the button, a blow counts, and the mic stops", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "fake microphone stream needs Chromium");
    await page.addInitScript(() => {
      window.__micAsked = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        window.__micAsked += 1;
        const ctx = new AudioContext();
        await ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.9; // a strong, steady "breath"
        const out = ctx.createMediaStreamDestination();
        osc.connect(gain).connect(out);
        osc.start();
        window.__fakeMic = out.stream;
        return out.stream;
      };
    });
    await openStory(page);
    await openGate(page);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 800 });
    expect(await page.evaluate(() => window.__micAsked)).toBe(0);
    await page.locator("[data-mic]").click();
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 6000 }).toMatch(/snuff|dark|sunrise/);
    expect(await page.evaluate(() => window.__micAsked)).toBe(1);
    expect(await page.evaluate(() => window.__fakeMic.getTracks().every((t) => t.readyState === "ended"))).toBe(true);
  });
});

test.describe("garden", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [variant, flowers, line] of [
    ["default", 24, "24 flowers, one for every year"],
    ["older", 31, "31 flowers, one for every year"],
    ["age-hidden", 24, "A whole field, just for today"],
  ]) {
    test(`one flower per year: ${variant}`, async ({ page }) => {
      await openStory(page, variant === "default" ? "/w/demo" : `/w/demo/${variant}`);
      await expect(page.locator("[data-flower]")).toHaveCount(flowers);
      await expect(page.locator('[data-scene="garden"]')).toContainText(line);
    });
  }

  test("the true bottom is the ending: everything finished and the clock at 6:40", async ({ page }) => {
    // A taller "largest viewport" than the stage, like a phone with its address bar shown.
    await page.addInitScript(() => {
      const style = document.createElement("style");
      style.textContent = ".sky { height: calc(100lvh + 90px) !important; }";
      document.addEventListener("DOMContentLoaded", () => document.head.append(style));
    });
    await openStory(page);
    await openGate(page);
    const lvhBottom = (await maxScroll(page)) - 90;
    for (const y of [lvhBottom, await maxScroll(page)]) {
      await scrollToY(page, y, { wait: 1200 });
      expect((await snapshot(page)).clock).toBe("6:40 AM");
      const unfinished = await page.$$eval('[data-ending], [data-word="message"], [data-bloom]', (els) =>
        els.filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
      );
      expect(unfinished, `unfinished at y=${y}`).toBe(0);
    }
    await expect(page.locator("[data-reply]")).toHaveAttribute("href", /^https:\/\/wa\.me\//);
    await expect(page.locator("[data-watch-again]")).toBeVisible();
  });

  test("watch again rewinds the sky to midnight; no number means no reply button", async ({ page }) => {
    await openStory(page, "/w/demo/no-reply");
    await openGate(page);
    await scrollToY(page, await maxScroll(page), { wait: 900 });
    await expect(page.locator("[data-reply]")).toHaveCount(0);
    await page.locator("[data-watch-again]").click();
    await expect.poll(async () => (await snapshot(page)).scene, { timeout: 8000 }).toBe("name");
    await page.waitForTimeout(1500);
    const at = await snapshot(page);
    expect(at.minute).toBe(0);
    expect(at.clock).toBe("12:00 AM");
  });

  for (const theme of ["rose", "jasmine"]) {
    test(`theme ${theme} changes the accent and the flowers, never the sky`, async ({ page }) => {
      await openStory(page, `/w/demo/theme-${theme}`);
      await expect(page.locator("[data-story]")).toHaveAttribute("data-theme", theme);
      await openGate(page);
      await scrollToY(page, await maxScroll(page), { wait: 900 });
      const s = await snapshot(page);
      expect(s.skyTop).toBe("#fbe9c9");
      await expect(page.locator(`.drift-${theme}`).first()).toBeAttached();
    });
  }
});

test.describe("reduced motion candle", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });

  test("a tap fades the flame; a second later the sunrise and its button appear", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    await page.locator("[data-flame-button]").scrollIntoViewIfNeeded();
    await settle(page);
    await page.locator("[data-flame-button]").click();
    const sunrise = page.getByRole("button", { name: "See the sunrise" });
    await expect(sunrise).toBeVisible({ timeout: 3000 });
    await expect(page.locator(".particles")).toBeHidden();
    await sunrise.click();
    await expect.poll(async () => (await snapshot(page)).scene).toBe("garden");
  });
});
