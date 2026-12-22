// Shared e2e helpers. Every test fails on any browser console error or page error.
import { test as base, expect } from "@playwright/test";

export const VIEWPORTS = {
  "360x800": { width: 360, height: 800 },
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "1440x900": { width: 1440, height: 900 },
};

export const PHONE = { viewport: VIEWPORTS["390x844"], isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

export const test = base.extend({
  consoleErrors: [
    async ({ page }, use) => {
      const errors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
      await use(errors);
      expect(errors, "browser console errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Opens a wish and waits for the story to be measured and painted. */
export async function openStory(page, path = "/w/demo") {
  await page.goto(path);
  await page.waitForSelector('[data-story][data-ready="true"]');
  await page.evaluate(() => document.fonts.ready);
  await settle(page, 2);
}

export async function openGate(page) {
  await page.locator('[data-scene="gate"] button').click();
  await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "open");
}

/** Waits n animation frames (paint happens on ScrollTrigger's next update). */
export async function settle(page, frames = 3) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const step = (left) => (left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    frames,
  );
}

export async function scrollToY(page, y, { wait = 0 } = {}) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await settle(page, 3);
  if (wait) await page.waitForTimeout(wait);
}

/** Tab to the next button: Safari's default Tab skips buttons, Option+Tab does not. */
export const nextKey = (browserName) => (browserName === "webkit" ? "Alt+Tab" : "Tab");

export const snapshot = (page) => page.evaluate(() => window.__midnight.snapshot());
export const metrics = (page) => page.evaluate(() => window.__midnight.metrics());
export const yFor = (page, id, local) => page.evaluate(([i, l]) => window.__midnight.yFor(i, l), [id, local]);
export const maxScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);

/** Largest per-channel difference between two #rrggbb colours. */
export function colourGap(a, b) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return Math.max(...x.map((v, i) => Math.abs(v - y[i])));
}

/** Waits until every image on screen has loaded (the photo line is lazy past the first two). */
export async function imagesOnScreen(page) {
  await page.waitForFunction(() =>
    [...document.images]
      .filter((img) => {
        const r = img.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      })
      .every((img) => img.complete && img.naturalWidth > 0),
  );
}

export async function sectionBoxes(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("[data-scene]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.scene, mode: el.dataset.mode || null, top: r.top + scrollY, height: r.height };
    }),
  );
}
