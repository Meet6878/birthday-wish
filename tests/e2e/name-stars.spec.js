// Her name in stars must be readable for every name (docs/DESIGN.md §6, scene 2):
// star targets rasterised at their drawn size overlap the text by IoU ≥ 0.55,
// every glyph holds at least 12 stars, and the caps hold. Screenshots of the
// held name go to screenshots/phase2/ for a look.
import { test, expect, openStory, openGate, scrollToY, yFor } from "./helpers.js";

const NAMES = [
  ["default", "Ananya", 1],
  ["hindi", "अनन्या", 1],
  ["long-name", "Alexandrina Victoria Seraphina Montclair", 2],
];
const SIZES = [
  { width: 360, height: 800, phone: true },
  { width: 1440, height: 900, phone: false },
];

for (const size of SIZES) {
  for (const [variant, name, lines] of NAMES) {
    test(`readable in stars: ${name} at ${size.width}px`, async ({ page, browserName }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await openStory(page, variant === "default" ? "/w/demo" : `/w/demo/${variant}`);
      await openGate(page);
      await scrollToY(page, await yFor(page, "name", 0.58), { wait: 1200 });
      const probe = await page.evaluate(() => window.__midnight.probe("name"));
      expect(probe, "stars were built").not.toBeNull();
      expect(probe.iou, "IoU of stars and text").toBeGreaterThanOrEqual(0.55);
      expect(probe.minPerGlyph, "stars in the emptiest glyph").toBeGreaterThanOrEqual(12);
      expect(probe.lines).toBe(lines);
      const long = lines > 1;
      const cap = size.phone ? (long ? 1100 : 700) : long ? 2200 : 1600;
      expect(probe.stars).toBeLessThanOrEqual(cap);
      if (long) expect(probe.radius).toBeGreaterThanOrEqual(1.6);
      // The heading stays for screen readers, but only the stars show.
      await expect(page.locator("[data-name]")).toHaveAttribute("data-stars", "ready");
      await expect(page.locator("[data-name]")).toHaveText(name);
      await page.screenshot({ path: `screenshots/phase2/name-${variant}-${size.width}-${browserName}.png` });
    });
  }
}

test("stars move away from a moving cursor, and spring back when it rests or leaves", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page);
  await openGate(page);
  await scrollToY(page, await yFor(page, "name", 0.55), { wait: 1200 });
  const push = async () => (await page.evaluate(() => window.__midnight.probe("name"))).push;
  const box = await page.locator("[data-name]").boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.3, y, { steps: 8 });
  await expect.poll(push).toBeGreaterThan(6);
  // A cursor resting on the name (where she clicked the gate) leaves no hole.
  await expect.poll(push, { timeout: 4000 }).toBeLessThan(1);
  await page.mouse.move(box.x + box.width * 0.6, y, { steps: 8 });
  await expect.poll(push).toBeGreaterThan(6);
  await page.mouse.move(20, 880, { steps: 4 });
  await expect.poll(push, { timeout: 4000 }).toBeLessThan(1);
});

test("the canvas loop stops once the name has passed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page);
  await openGate(page);
  await scrollToY(page, await yFor(page, "name", 0.5), { wait: 600 });
  expect((await page.evaluate(() => window.__midnight.particles())).running).toBe(true);
  await scrollToY(page, await yFor(page, "lanterns", 0.5), { wait: 600 });
  await expect.poll(async () => (await page.evaluate(() => window.__midnight.particles())).running).toBe(false);
});
