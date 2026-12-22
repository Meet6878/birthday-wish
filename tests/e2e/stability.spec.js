// Things that are hard to fix later: reload, rotation, resize, address bar.
import { test, expect, PHONE, openStory, openGate, scrollToY, snapshot, settle } from "./helpers";

test("reloading mid-story starts at the gate with no colour flash", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page);
  await openGate(page);
  const y = await page.evaluate(() => window.__midnight.yFor("letter", 0.6));
  await scrollToY(page, y, { wait: 300 });
  expect((await snapshot(page)).text).toBe("light");

  // Record every frame of the reload, from the first one the page paints.
  await page.addInitScript(() => {
    window.__frames = [];
    const sample = () => {
      const layers = [...document.querySelectorAll('[data-sky="top"] .sky-layer')];
      window.__frames.push({
        y: window.scrollY,
        layers: layers.map((el) => Number(getComputedStyle(el).opacity)),
        clock: document.querySelector("[data-clock]")?.textContent ?? null,
      });
      if (window.__frames.length < 240) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.reload();
  await page.waitForSelector('[data-story][data-ready="true"]');
  await page.waitForTimeout(1500);

  const frames = await page.evaluate(() => window.__frames);
  const painted = frames.filter((f) => f.layers.length > 0);
  expect(painted.length).toBeGreaterThan(30);
  for (const frame of painted) {
    expect(frame.y).toBe(0);
    expect(frame.layers[0]).toBe(1);
    expect(frame.layers.slice(1).every((o) => o === 0), `sky layers ${frame.layers}`).toBe(true);
    expect(frame.clock).toBe("11:59 PM");
  }
  await expect(page.locator("[data-story]")).toHaveAttribute("data-gate", "locked");
  const s = await snapshot(page);
  expect(s).toMatchObject({ y: 0, scene: "gate", clock: "11:59 PM", skyTop: "#0c1226" });
  // Still locked: scrolling does nothing until she taps.
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(400);
  expect((await snapshot(page)).y).toBe(0);
});

test.describe("phone", () => {
  test.use(PHONE);

  test("rotating keeps her in the same scene and moment", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    for (const [id, local] of [
      ["photos", 0.5],
      ["lanterns", 0.42],
      ["letter", 0.3],
      ["candle", 0.2],
    ]) {
      await page.setViewportSize({ width: 390, height: 844 });
      await settle(page, 20);
      await page.waitForTimeout(400);
      const y = await page.evaluate(([i, l]) => window.__midnight.yFor(i, l), [id, local]);
      await scrollToY(page, y, { wait: 300 });
      const portrait = await snapshot(page);

      await page.setViewportSize({ width: 844, height: 390 });
      await expect.poll(async () => (await snapshot(page)).refreshes, { timeout: 5000 }).toBeGreaterThan(portrait.refreshes);
      await page.waitForTimeout(300);
      const landscape = await snapshot(page);
      expect(landscape.scene, `${id} after rotation`).toBe(id);
      expect(Math.abs(landscape.local - local), `${id} local`).toBeLessThan(0.02);
      expect(Math.abs(landscape.minute - portrait.minute), `${id} minute`).toBeLessThan(1);

      await page.setViewportSize({ width: 390, height: 844 });
      await expect.poll(async () => (await snapshot(page)).refreshes, { timeout: 5000 }).toBeGreaterThan(landscape.refreshes);
      await page.waitForTimeout(300);
      const back = await snapshot(page);
      expect(back.scene).toBe(id);
      expect(Math.abs(back.local - local)).toBeLessThan(0.02);
    }
  });

  test("an address-bar-sized height change does not re-layout or move her", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const y = await page.evaluate(() => window.__midnight.yFor("photos", 0.4));
    await scrollToY(page, y, { wait: 400 });
    const before = await snapshot(page);
    // Emulation also shrinks svh, which a real address bar never does, so only
    // the scroll layer is checked here: no ScrollTrigger refresh, no jump.
    await page.setViewportSize({ width: 390, height: 784 });
    await page.waitForTimeout(800);
    const after = await snapshot(page);
    expect(after.refreshes).toBe(before.refreshes);
    expect(after.y).toBe(before.y);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    expect((await snapshot(page)).refreshes).toBe(before.refreshes);
  });
});

test("desktop resize keeps her in the same scene", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page);
  await openGate(page);
  const y = await page.evaluate(() => window.__midnight.yFor("lanterns", 0.4));
  await scrollToY(page, y, { wait: 300 });
  const before = await snapshot(page);
  await page.setViewportSize({ width: 1000, height: 640 });
  await expect.poll(async () => (await snapshot(page)).refreshes, { timeout: 5000 }).toBeGreaterThan(before.refreshes);
  await page.waitForTimeout(300);
  const after = await snapshot(page);
  expect(after.scene).toBe("lanterns");
  expect(Math.abs(after.local - 0.4)).toBeLessThan(0.02);
});
