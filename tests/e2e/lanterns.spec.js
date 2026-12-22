// Scene 4, the lanterns: every reason fully open for its reading time, one at a
// time, never cut off; tap and scroll both open; back up resets; the lights stay
// in the sky until dawn.
import { nextKey, test, expect, VIEWPORTS, openStory, openGate, scrollToY, snapshot, yFor } from "./helpers";
import { lanternPlan } from "@/lib/pacing";
import { LONG_REASONS } from "@/data/demo-texts";
import { DEMO_WISH } from "@/data/demo-wish";

const probe = (page) => page.evaluate(() => window.__midnight.probe("lanterns"));
const isOpen = (paper) => paper.clip === "none" || /^inset\((0(px|%)?\s*)+\)$/.test(paper.clip);
async function goTo(page, local, wait = 1000) {
  await scrollToY(page, await yFor(page, "lanterns", local), { wait });
}
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

for (const [name, viewport] of [
  ["360x800", VIEWPORTS["360x800"]],
  ["390x844", VIEWPORTS["390x844"]],
  ["768x1024", VIEWPORTS["768x1024"]],
  ["1440x900", VIEWPORTS["1440x900"]],
  ["844x390", { width: 844, height: 390 }],
]) {
  test(`ten 140-character reasons: each fully open and on screen, alone, never cut off (${name})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await openStory(page, "/w/demo/long-reasons");
    await openGate(page);
    const plan = lanternPlan(LONG_REASONS);
    const chrome = await page.evaluate(() =>
      ["[data-clock-pill]", ".sound-button, [data-sound]"].map((s) => document.querySelector(s)?.getBoundingClientRect().toJSON()).filter(Boolean),
    );
    for (let i = 0; i < LONG_REASONS.length; i++) {
      const [a, b] = plan.lanterns[i].open;
      for (const local of [a + 0.0015, (a + b) / 2, b - 0.0015]) {
        await goTo(page, local, 900);
        const { papers } = await probe(page);
        const paper = papers[i];
        expect(isOpen(paper), `reason ${i + 1} open at ${local.toFixed(3)}: ${paper.clip}`).toBe(true);
        expect(paper.opacity).toBe(1);
        expect(paper.overflow, `reason ${i + 1} cut off`).toBeLessThanOrEqual(0);
        expect(paper.box.top).toBeGreaterThanOrEqual(0);
        expect(paper.box.left).toBeGreaterThanOrEqual(0);
        expect(paper.box.right).toBeLessThanOrEqual(viewport.width);
        expect(paper.box.bottom, `reason ${i + 1} bottom`).toBeLessThanOrEqual(viewport.height);
        for (const box of chrome) expect(overlaps(paper.box, box), `reason ${i + 1} under the clock or sound button`).toBe(false);
        // Every other scroll is rolled up or gone.
        papers.forEach((other, k) => {
          if (k !== i) expect(isOpen(other) && other.opacity > 0 && other.box.top < viewport.height, `reason ${k + 1} open with ${i + 1}`).toBe(false);
        });
      }
    }
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: VIEWPORTS["390x844"] });

  test("a tap opens a lantern at once; scrolling on rolls it up; scrolling back resets it", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const plan = lanternPlan(DEMO_WISH.reasons);
    const { rise, open, float } = plan.lanterns[1];
    await goTo(page, (rise[0] + rise[1] * 3) / 4, 1000);
    expect(isOpen((await probe(page)).papers[1])).toBe(false);
    // A real tap where the lantern is (locator.click() would scroll the page first).
    const body = await page.locator('[data-lantern="1"] [data-lantern-body]').boundingBox();
    expect(body.y + body.height / 2, "the rising lantern is on screen").toBeLessThan(844);
    await page.mouse.click(body.x + body.width / 2, body.y + body.height / 2);
    await expect.poll(async () => isOpen((await probe(page)).papers[1]), { timeout: 4000 }).toBe(true);
    const s = await snapshot(page);
    expect(s.scene).toBe("lanterns");
    expect(s.local).toBeGreaterThanOrEqual(open[0]);
    expect(s.local).toBeLessThan(open[1]);

    await goTo(page, float[1] + 0.01, 1100);
    let state = await probe(page);
    expect(isOpen(state.papers[1])).toBe(false);
    expect(state.papers[1].opacity).toBe(0);

    await goTo(page, rise[0], 1200);
    state = await probe(page);
    expect(isOpen(state.papers[1])).toBe(false);
    expect(state.papers[1].opacity).toBe(1);
    expect(state.papers[1].box.top, "back below the stage").toBeGreaterThan(844);
  });

  test("keyboard only: Tab to a lantern scrolls it open", async ({ page, browserName }) => {
    await openStory(page);
    await openGate(page);
    const plan = lanternPlan(DEMO_WISH.reasons);
    await goTo(page, 0.005, 600);
    await page.locator('[data-lantern="0"] [data-lantern-body]').focus();
    await page.keyboard.press(nextKey(browserName));
    await expect(page.locator('[data-lantern="1"] [data-lantern-body]')).toBeFocused();
    await expect.poll(async () => isOpen((await probe(page)).papers[1]), { timeout: 4000 }).toBe(true);
    const { open } = plan.lanterns[1];
    const local = (await snapshot(page)).local;
    expect(local).toBeGreaterThan(open[0]);
    expect(local).toBeLessThan(open[1]);
  });

  test("the lanterns stay in the sky as warm lights until dawn", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const lights = () => page.$$eval('[data-sky="lantern"]', (els) => els.map((el) => Number(el.style.opacity)));
    expect(await lights()).toHaveLength(DEMO_WISH.reasons.length);
    expect((await lights()).every((o) => o === 0)).toBe(true);
    await scrollToY(page, await yFor(page, "letter", 0.5), { wait: 300 });
    expect((await lights()).every((o) => o > 0.7), "in the letter's sky").toBe(true);
    await scrollToY(page, await yFor(page, "candle", 0.3), { wait: 300 });
    expect((await lights()).every((o) => o > 0.5), "while the candle burns").toBe(true);
    await scrollToY(page, await yFor(page, "garden", 0), { wait: 300 });
    expect((await lights()).every((o) => o === 0), "gone by sunrise").toBe(true);
  });

  test("Hindi reasons fit and read whole", async ({ page }) => {
    await openStory(page, "/w/demo/hindi");
    await openGate(page);
    await expect(page.locator('[data-lantern="0"] [data-reason]')).toHaveText(/पंचलाइन/);
    const plan = lanternPlan((await page.$$eval("[data-reason]", (els) => els.map((el) => el.textContent))));
    for (const [i, lantern] of plan.lanterns.entries()) {
      await goTo(page, (lantern.open[0] + lantern.open[1]) / 2, 900);
      const paper = (await probe(page)).papers[i];
      expect(isOpen(paper)).toBe(true);
      expect(paper.overflow).toBeLessThanOrEqual(0);
      expect(paper.box.bottom).toBeLessThanOrEqual(844);
    }
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: VIEWPORTS["390x844"] });

  test("every lantern in a column, every scroll open", async ({ page }) => {
    await openStory(page);
    const boxes = await page.$$eval("[data-lantern]", (els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom);
    const papers = await page.$$eval("[data-paper]", (els) => els.map((el) => getComputedStyle(el).clipPath));
    expect(papers.every((c) => c === "none")).toBe(true);
  });
});
