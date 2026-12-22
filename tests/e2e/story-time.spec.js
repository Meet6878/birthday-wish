// Scroll is the only thing that moves time: down and back up give the same
// sky and clock at every point, and the painted sky matches lib/story.js.
import { test, expect, openStory, openGate, scrollToY, snapshot, maxScroll, colourGap, settle } from "./helpers";

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`down and back up reverse sky and clock exactly (${viewport.width}x${viewport.height})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page);
    await openGate(page);
    const end = await maxScroll(page);
    const points = Array.from({ length: 41 }, (_, i) => Math.round((end * i) / 40));

    const down = [];
    let lastMinute = -1;
    for (const y of points) {
      await scrollToY(page, y);
      const s = await snapshot(page);
      expect(s.y).toBe(y);
      expect(s.minute).toBeGreaterThanOrEqual(lastMinute);
      expect(colourGap(s.skyTop, s.expectedSky.top), `sky at y=${y}`).toBeLessThanOrEqual(2);
      lastMinute = s.minute;
      down.push(s);
    }
    expect(down.at(-1).clock).toBe("6:40 AM");
    expect(down.at(-1).text).toBe("dark");

    for (let i = points.length - 1; i >= 0; i--) {
      await scrollToY(page, points[i]);
      const s = await snapshot(page);
      const d = down[i];
      expect({ scene: s.scene, clock: s.clock, text: s.text, skyTop: s.skyTop }, `at y=${points[i]}`).toEqual({
        scene: d.scene,
        clock: d.clock,
        text: d.text,
        skyTop: d.skyTop,
      });
      expect(s.minute).toBeCloseTo(d.minute, 9);
    }
    expect((await snapshot(page)).clock).toBe("12:00 AM");
  });
}

test("smooth wheel scrolling down and up lands back on the same moment", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page);
  await openGate(page);
  const start = await page.evaluate(() => window.__midnight.yFor("photos", 0.3));
  await scrollToY(page, start, { wait: 300 });
  const before = await snapshot(page);
  await page.mouse.move(700, 450);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 300);
  await page.waitForTimeout(1500);
  const middle = await snapshot(page);
  expect(middle.minute).toBeGreaterThan(before.minute);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -300);
  await page.waitForTimeout(1500);
  await settle(page);
  const after = await snapshot(page);
  expect(after.y).toBe(before.y);
  expect(after.clock).toBe(before.clock);
  expect(after.skyTop).toBe(before.skyTop);
});

test("the clock is hidden only in the text-free window", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page);
  await openGate(page);
  const clock = page.locator(".story-clock");
  for (const [local, visible] of [
    [0.3, true],
    [0.52, false],
    [0.62, false],
    [0.75, true],
  ]) {
    const y = await page.evaluate((l) => window.__midnight.yFor("candle", l), local);
    await scrollToY(page, y, { wait: 700 });
    const opacity = Number(await clock.evaluate((el) => getComputedStyle(el).opacity));
    if (visible) expect(opacity, `clock at candle ${local}`).toBe(1);
    else expect(opacity, `clock at candle ${local}`).toBe(0);
  }
});

test("each scene starts from its start state, also after a refresh", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page);
  await openGate(page);
  const check = async (label) => {
    for (const [scene, selector, prop, expected] of [
      ["name", '[data-word="happy"]', "opacity", 0],
      ["photos", "[data-blank]", "opacity", 1],
      ["photos", "[data-tone]", "opacity", 1],
      ["photos", "[data-bulb-glow]", "opacity", 0],
      ["lanterns", "[data-paper]", "clip", 1],
      ["letter", "[data-sheet]", "opacity", 0],
      ["letter", "[data-lamp]", "opacity", 0],
      ["letter", "[data-lamp-on]", "opacity", 0],
      ["candle", "[data-vignette]", "opacity", 0],
      ["candle", "[data-cake]", "opacity", 0],
      ["garden", "[data-bloom]", "opacity", 0],
      ["garden", '[data-word="message"]', "opacity", 0],
      ["garden", "[data-ending]", "opacity", 0],
    ]) {
      const y = await page.evaluate((id) => window.__midnight.yFor(id, 0), scene);
      await scrollToY(page, y, { wait: 900 });
      const values = await page.$$eval(
        selector,
        (els, p) =>
          els.map((el) => {
            const style = getComputedStyle(el);
            if (p === "opacity") return Number(style.opacity);
            if (p === "clip") return style.clipPath.includes("100%") ? 1 : 0; // rolled up
            const m = style.transform.match(/matrix\(([^,]+)/);
            return m ? Number(m[1]) : 1;
          }),
        prop,
      );
      for (const v of values) expect(v, `${label}: ${scene} ${selector}`).toBeCloseTo(expected, 2);
    }
  };
  await check("after load");
  const before = (await snapshot(page)).refreshes;
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect.poll(async () => (await snapshot(page)).refreshes).toBeGreaterThan(before);
  await check("after a resize refresh");
});
