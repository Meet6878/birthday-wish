// Scene 5, the letter: ink follows her scroll line by line, the newest line
// stays comfortable to read, line breaks are kept, Hindi works, and both a
// 2-line and a full 2,000-character letter end well. Plus the sender rule (A).
import { test, expect, VIEWPORTS, openStory, openGate, scrollToY, yFor } from "./helpers";
import { letterPlan } from "@/lib/pacing";
import { LONG_LETTER, SHORT_LETTER, HINDI } from "@/data/demo-texts";
import { DEMO_WISH } from "@/data/demo-wish";

const probe = (page) => page.evaluate(() => window.__midnight.probe("letter"));
async function goTo(page, local, wait = 1000) {
  await scrollToY(page, await yFor(page, "letter", local), { wait });
}

for (const [variant, letter] of [
  ["short-letter", SHORT_LETTER],
  ["default", DEMO_WISH.letter],
  ["long-letter", LONG_LETTER],
  ["hindi", HINDI.letter],
]) {
  for (const [name, viewport] of [
    ["390x844", VIEWPORTS["390x844"]],
    ["1440x900", VIEWPORTS["1440x900"]],
  ]) {
    test(`${variant}: line by line with her scroll, the newest line always comfortable (${name})`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await openStory(page, variant === "default" ? "/w/demo" : `/w/demo/${variant}`);
      await openGate(page);
      const plan = letterPlan(letter);
      await goTo(page, plan.ink[0] * 0.5);
      let state = await probe(page);
      expect(state.inked).toBe(0);
      let inked = 0;
      const steps = 12;
      for (let k = 1; k <= steps; k++) {
        await goTo(page, plan.ink[0] + ((plan.ink[1] - plan.ink[0]) * k) / (steps + 0.5), 900);
        state = await probe(page);
        expect(state.inked, `step ${k}`).toBeGreaterThanOrEqual(inked);
        inked = state.inked;
        expect(state.newest).toBeGreaterThanOrEqual(0);
        expect(state.newestCentre, `newest line at step ${k}`).toBeGreaterThan(0.25);
        expect(state.newestCentre, `newest line at step ${k}`).toBeLessThan(0.66);
      }
      expect(inked).toBeLessThan(state.lines);
      await goTo(page, 1, 1200);
      state = await probe(page);
      expect(state.inked).toBe(state.lines);
      const ending = await page.locator("[data-flourish]").boundingBox();
      expect(ending.y + ending.height, "the ending is on screen").toBeLessThanOrEqual(viewport.height);
      expect(ending.y).toBeGreaterThan(viewport.height * 0.2);
      // Scrolling back takes the ink away again.
      await goTo(page, 0, 1200);
      expect((await probe(page)).inked).toBe(0);
    });
  }
}

test("line breaks are kept: one block per line, a gap per blank line", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS["390x844"]);
  await openStory(page);
  const lines = DEMO_WISH.letter.split("\n");
  await expect(page.locator(".letter-text")).toHaveCount(lines.filter((l) => l.trim()).length);
  await expect(page.locator(".letter-gap")).toHaveCount(lines.filter((l) => !l.trim()).length);
  await expect(page.locator(".letter-text").first()).toHaveText(lines[0]);
});

test("Hindi lines split by whole words, never inside one", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS["390x844"]);
  await openStory(page, "/w/demo/hindi");
  await openGate(page);
  await goTo(page, 0.5);
  const { texts } = await probe(page);
  const words = new Set(HINDI.letter.split(/\s+/).filter(Boolean));
  for (const text of texts.slice(1)) for (const word of text.trim().split(/\s+/)) expect(words.has(word), `"${word}"`).toBe(true);
});

test.describe("A: the sender's name", () => {
  test.use({ viewport: VIEWPORTS["390x844"] });

  test("start: named at the gate, and the letter is signed", async ({ page }) => {
    await openStory(page, "/w/demo/sender-start");
    await expect(page.locator('[data-scene="gate"]')).toContainText("from Kabir");
    await expect(page.locator(".letter-sign")).toHaveText("— Kabir");
    await expect(page.locator('[data-scene="garden"]')).not.toContainText("Kabir");
    await openGate(page);
    await goTo(page, 1, 1200);
    const state = await probe(page);
    expect(state.texts.at(-1).trim()).toBe("— Kabir");
    expect(state.inked).toBe(state.lines);
  });

  test("end: the letter ends unsigned with a drawn flourish; the name first appears in the garden", async ({ page }) => {
    await openStory(page);
    await expect(page.locator('[data-scene="gate"]')).not.toContainText("Kabir");
    await expect(page.locator('[data-scene="letter"]')).not.toContainText("Kabir");
    await expect(page.locator(".letter-sign")).toHaveCount(0);
    await expect(page.locator('[data-scene="garden"]')).toContainText("— Kabir");
    await openGate(page);
    const plan = letterPlan(DEMO_WISH.letter);
    // Share of the flourish drawn, from DrawSVG's dash pattern.
    const drawn = () =>
      page.locator("[data-flourish] path").evaluate((el) => {
        const dash = getComputedStyle(el).strokeDasharray;
        return dash === "none" ? 1 : parseFloat(dash) / el.getTotalLength();
      });
    await goTo(page, plan.flourish[0] - 0.01, 1100);
    expect(await drawn()).toBeLessThan(0.02);
    await goTo(page, plan.flourish[1] + 0.02, 1100);
    expect(await drawn()).toBeGreaterThan(0.98);
  });

  test("never: the name is nowhere, not even in the page source", async ({ page, request }) => {
    const html = await (await request.get("/w/demo/sender-never")).text();
    expect(html).not.toContain("Kabir");
    await openStory(page, "/w/demo/sender-never");
    expect(await page.locator("body").innerText()).not.toContain("Kabir");
    await expect(page.locator("[data-flourish]")).toHaveCount(1);
  });
});
