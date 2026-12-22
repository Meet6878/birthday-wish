// 4x CPU slowdown (Chromium only: it goes through the DevTools protocol).
// Frame times while she taps the gate, scrolls through the two peaks and
// watches the sunrise, plus layout shift and the largest paint on load; and
// through the middle scenes with 15 photos.
// Headless Chromium draws without a GPU, so a real phone does better than
// this; the limits are generous and the numbers are printed so changes show.
import { test, expect, openStory, settle, snapshot, yFor } from "./helpers.js";

test.use({ viewport: { width: 390, height: 844 } });
test.setTimeout(120_000);

const RATE = 4;

/** Starts counting animation frames, runs `action`, and returns the frame-time spread. */
async function frames(page, action) {
  await page.evaluate(() => {
    const times = [];
    let last = performance.now();
    window.__frameLog = { times, on: true };
    const tick = (now) => {
      times.push(now - last);
      last = now;
      if (window.__frameLog.on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await action();
  return page.evaluate(() => {
    window.__frameLog.on = false;
    const sorted = window.__frameLog.times.slice(1).sort((a, b) => a - b);
    const at = (p) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]);
    return {
      frames: sorted.length,
      median: at(0.5),
      p95: at(0.95),
      worst: Math.round(sorted.at(-1)),
      over50: sorted.filter((t) => t > 50).length,
    };
  });
}

/** Wheels from the current place to `to` in steps, the way a trackpad would. */
async function wheelTo(page, to) {
  for (let i = 0; i < 200; i += 1) {
    const { y } = await snapshot(page);
    if (y >= to - 2) return;
    await page.mouse.wheel(0, Math.min(120, to - y));
    await page.waitForTimeout(60);
  }
}

test("4x CPU: the peaks stay smooth enough, nothing shifts, and the first paint is quick", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  await page.addInitScript(() => {
    window.__vitals = { cls: 0, lcp: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__vitals.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      window.__vitals.lcp = list.getEntries().at(-1).startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  await openStory(page);
  await page.mouse.move(195, 420);
  const report = {};
  report.gateTap = await frames(page, async () => {
    await page.locator('[data-scene="gate"] button').click();
    await page.waitForTimeout(1500);
  });
  const vitals = await page.evaluate(() => window.__vitals);

  report.nameScroll = await frames(page, async () => wheelTo(page, await yFor(page, "name", 1)));
  await page.evaluate((y) => window.scrollTo(0, y), await yFor(page, "candle", 0));
  await settle(page, 30);
  report.candleScroll = await frames(page, async () => wheelTo(page, await yFor(page, "candle", 0.3)));
  await page.waitForTimeout(800);
  report.sunrise = await frames(page, async () => {
    await page.locator("[data-flame-button]").click();
    await expect.poll(async () => (await snapshot(page)).auto, { timeout: 20_000 }).toBe("done");
  });
  report.gardenScroll = await frames(page, async () => {
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await wheelTo(page, end);
    await page.waitForTimeout(800);
  });

  console.log(JSON.stringify({ cpu: `${RATE}x`, cls: Number(vitals.cls.toFixed(4)), lcpMs: Math.round(vitals.lcp), ...report }));
  expect(vitals.cls).toBeLessThan(0.05);
  expect(vitals.lcp).toBeLessThan(4000);
  for (const [name, r] of Object.entries(report)) {
    expect(r.median, `${name} median frame`).toBeLessThanOrEqual(50);
    expect(r.p95, `${name} 95th-percentile frame`).toBeLessThanOrEqual(150);
  }
  // The sunrise still arrives in the garden with the clock running.
  expect((await snapshot(page)).scene).toBe("garden");
});

test("4x CPU: 15 photos, the lanterns and the letter scroll smoothly", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  await openStory(page, "/w/demo/fifteen-photos");
  await page.mouse.move(195, 420);
  await page.locator('[data-scene="gate"] button').click();
  await page.waitForTimeout(1500);
  const report = {};
  const from = async (id, local) => {
    await page.evaluate((y) => window.scrollTo(0, y), await yFor(page, id, local));
    await settle(page, 30);
    await page.waitForTimeout(600);
  };
  await from("photos", 0);
  report.photoScroll = await frames(page, async () => wheelTo(page, await yFor(page, "photos", 0.6)));
  await from("lanterns", 0);
  report.lanternScroll = await frames(page, async () => wheelTo(page, await yFor(page, "lanterns", 0.35)));
  await from("letter", 0.1);
  report.letterScroll = await frames(page, async () => wheelTo(page, await yFor(page, "letter", 0.6)));

  console.log(JSON.stringify({ cpu: `${RATE}x`, ...report }));
  for (const [name, r] of Object.entries(report)) {
    expect(r.median, `${name} median frame`).toBeLessThanOrEqual(50);
    expect(r.p95, `${name} 95th-percentile frame`).toBeLessThanOrEqual(150);
  }
  // Every photo she passed developed, and none before it loaded.
  const { prints } = await page.evaluate(() => window.__midnight.probe("photos"));
  for (const print of prints.slice(0, 8)) {
    expect(print.state).toBe("ready");
    expect(print.blank).toBe(0);
  }
});
