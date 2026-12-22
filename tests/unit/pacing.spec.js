// Scroll plans for the middle scenes (src/lib/pacing.js), the sender rule
// (src/lib/sender.js) and the lantern lights that stay in the sky. No browser.
import { test, expect } from "@playwright/test";
import { LANTERN, NORMAL_SCROLL, READ_CPS, lanternPlan, letterPlan, photoPlan, readingSvh } from "@/lib/pacing";
import { senderShownIn } from "@/lib/sender";
import { buildStory, MINUTE } from "@/lib/story";
import { lanternGlowAt, lanternLights } from "@/lib/atmosphere";
import { buildPublicWish } from "@/lib/public-wish";
import { getDemoWish } from "@/data/demo-variants";
import { LONG_LETTER, LONG_REASONS, SHORT_LETTER } from "@/data/demo-texts";

const NOW = Date.parse("2026-12-22T18:00:00Z");
const wishOf = (variant) => buildPublicWish(getDemoWish(variant), NOW);
const heightOf = (variant, id) => buildStory(wishOf(variant)).scenes.find((s) => s.id === id)?.heightSvh;

test.describe("B: every reason stays open long enough to read at a normal scroll", () => {
  test("the test texts are at the PRD limits", () => {
    expect(LONG_REASONS).toHaveLength(10);
    for (const reason of LONG_REASONS) expect(reason).toHaveLength(140);
    expect(LONG_LETTER).toHaveLength(2000);
  });

  test("reading 140 characters takes about 6.3 s, 1.27 screens at one screen every 5 s", () => {
    expect(NORMAL_SCROLL).toBe(0.2);
    const seconds = 0.5 + 140 / READ_CPS;
    expect(seconds).toBeCloseTo(6.33, 2);
    expect(readingSvh(140)).toBeCloseTo(100 * NORMAL_SCROLL * seconds, 6);
  });

  for (const variant of ["default", "long-reasons", "hindi"]) {
    test(`${variant}: each reason is fully open for its reading time, and only one at a time`, () => {
      const { reasons } = wishOf(variant);
      const plan = lanternPlan(reasons);
      plan.lanterns.forEach((lantern, i) => {
        const openSvh = (lantern.open[1] - lantern.open[0]) * plan.scrollSvh;
        expect(openSvh, `reason ${i + 1}`).toBeGreaterThanOrEqual(readingSvh(reasons[i].length) - 1e-6);
        expect(openSvh).toBeGreaterThanOrEqual(LANTERN.minOpenSvh);
        const next = plan.lanterns[i + 1];
        // The next scroll starts unrolling only after this one has rolled up.
        if (next) expect(next.unroll[0]).toBeGreaterThanOrEqual(lantern.rollUp[1]);
        for (const span of Object.values(lantern)) {
          expect(span[0]).toBeGreaterThanOrEqual(0);
          expect(span[1]).toBeLessThanOrEqual(1);
          expect(span[1]).toBeGreaterThan(span[0]);
        }
      });
      // A still beat after the last lantern has floated away.
      expect((1 - plan.lanterns.at(-1).float[1]) * plan.scrollSvh).toBeGreaterThanOrEqual(LANTERN.stillSvh - 1);
      expect(heightOf(variant, "lanterns")).toBe(100 + plan.scrollSvh);
    });
  }

  test("ten 140-character reasons make a scene of about 20 screens", () => {
    const h = heightOf("long-reasons", "lanterns");
    expect(h).toBeGreaterThan(1900);
    expect(h).toBeLessThan(2100);
  });
});

test.describe("photo line plan", () => {
  for (const count of [1, 2, 8, 15]) {
    test(`${count} photos: every print rests at the centre, in order, before a still beat`, () => {
      const plan = photoPlan(count);
      expect(plan.prints).toHaveLength(count);
      let last = 0;
      for (const p of plan.prints) {
        expect(p.arrive).toBeGreaterThanOrEqual(last);
        expect(p.leave).toBeGreaterThan(p.arrive);
        last = p.leave;
      }
      expect(plan.prints[0].arrive).toBeGreaterThan(0);
      expect((1 - plan.prints.at(-1).leave) * plan.scrollSvh).toBeGreaterThanOrEqual(20);
    });
  }

  test("heights: 1 and 2 photos use the floor, 15 the cap", () => {
    expect(heightOf("one-photo", "photos")).toBe(250);
    expect(heightOf("two-photos", "photos")).toBe(250);
    expect(heightOf("default", "photos")).toBe(100 + 8 * 60);
    expect(heightOf("fifteen-photos", "photos")).toBe(1000);
  });
});

test.describe("letter plan", () => {
  test("a 2-line letter gets the floor; ink sits between the unfold and the ending", () => {
    const plan = letterPlan(SHORT_LETTER);
    expect(plan.scrollSvh).toBe(150);
    expect(plan.unfold[1]).toBe(plan.ink[0]);
    expect(plan.ink[1]).toBe(plan.flourish[0]);
    expect(plan.flourish[1]).toBeLessThan(1);
  });

  test("a 2,000-character letter gets about 8 svh a line, under the cap", () => {
    const plan = letterPlan(LONG_LETTER);
    expect(plan.lines).toBeGreaterThan(55);
    const perLine = ((plan.ink[1] - plan.ink[0]) * plan.scrollSvh) / plan.lines;
    expect(perLine).toBeCloseTo(8, 6);
    expect(heightOf("long-letter", "letter")).toBe(100 + plan.scrollSvh);
  });
});

test.describe("A: the sender's name", () => {
  const places = (variant) => ["gate", "letter", "garden"].filter((p) => senderShownIn(wishOf(variant), p));

  test("start: at the gate and signing the letter", () => {
    expect(places("sender-start")).toEqual(["gate", "letter"]);
  });

  test("end: only in the garden, so the letter stays unsigned", () => {
    expect(places("default")).toEqual(["garden"]);
  });

  test("never, or no name: nowhere, and not in the page data at all", () => {
    expect(places("sender-never")).toEqual([]);
    const never = wishOf("sender-never");
    expect(never.sender).toBeNull();
    expect(JSON.stringify(never)).not.toContain("Kabir");
    expect(places("default")).toEqual(["garden"]);
    const unnamed = buildPublicWish({ ...getDemoWish("sender-start"), senderName: " " }, NOW);
    expect(["gate", "letter", "garden"].filter((p) => senderShownIn(unnamed, p))).toEqual([]);
  });
});

test.describe("lantern lights", () => {
  test("one light per reason, arriving in order during the lantern scene", () => {
    const wish = wishOf("default");
    const lights = lanternLights(buildStory(wish), wish.reasons);
    expect(lights).toHaveLength(wish.reasons.length);
    let last = MINUTE.lanterns;
    for (const light of lights) {
      expect(light.from).toBeGreaterThan(last - 1e-9);
      expect(light.to).toBeGreaterThan(light.from);
      expect(light.to).toBeLessThanOrEqual(MINUTE.letter);
      last = light.from;
    }
    expect(lanternLights(buildStory(wishOf("no-reasons")), [])).toEqual([]);
  });

  test("a light glows from its arrival until dawn, then is gone by sunrise", () => {
    const light = { x: 0.5, y: 0.2, from: 160, to: 162 };
    expect(lanternGlowAt(light, 150).opacity).toBe(0);
    expect(lanternGlowAt(light, 162).opacity).toBeCloseTo(1, 6);
    expect(lanternGlowAt(light, 300).opacity).toBeGreaterThan(0.6);
    expect(lanternGlowAt(light, MINUTE.flameOut).opacity).toBeGreaterThan(0.6);
    expect(lanternGlowAt(light, MINUTE.garden).opacity).toBe(0);
    expect(lanternGlowAt(light, 300).lift).toBeGreaterThan(0);
  });
});
