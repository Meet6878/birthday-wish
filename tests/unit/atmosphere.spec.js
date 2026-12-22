// Star field, sun and music level keyed to story time (src/lib/atmosphere.js).
import { test, expect } from "@playwright/test";
import { MINUTE } from "@/lib/story";
import { musicLevelAt, starsAt, sunAt, sunRimAt, sunWarmthAt } from "@/lib/atmosphere";

test.describe("atmosphere", () => {
  test("stars stay out all night and thin out only after the dark hold", () => {
    for (const m of [0, 120, MINUTE.candle, MINUTE.flameOut, MINUTE.darkEnd]) expect(starsAt(m)).toBe(1);
    expect(starsAt(MINUTE.rose)).toBeLessThan(1);
    expect(starsAt(MINUTE.garden)).toBe(0);
  });

  test("the sun is down until the garden, then climbs to the top of its path by 6:40", () => {
    expect(sunAt(MINUTE.candle)).toBe(0);
    expect(sunAt(MINUTE.garden)).toBe(0);
    expect(sunAt(385)).toBeGreaterThan(0.5);
    expect(sunAt(MINUTE.end)).toBe(1);
    // The rim comes up over the candle's last ten minutes, so 100% of the candle
    // shows it on the horizon (DESIGN.md §6), then the climb takes over.
    expect(sunRimAt(MINUTE.rose)).toBe(0);
    expect(sunRimAt(MINUTE.garden - 10)).toBe(0);
    expect(sunRimAt(MINUTE.garden - 5)).toBeGreaterThan(0.5);
    expect(sunRimAt(MINUTE.garden)).toBe(1);
    expect(sunRimAt(MINUTE.end)).toBe(1);
    expect(sunWarmthAt(MINUTE.garden)).toBe(1);
    expect(sunWarmthAt(MINUTE.end)).toBe(0);
    let last = -1;
    for (let m = MINUTE.garden; m <= MINUTE.end; m += 1) {
      expect(sunAt(m)).toBeGreaterThanOrEqual(last);
      last = sunAt(m);
    }
  });

  test("music dips to near silence through the dark second, then swells back", () => {
    expect(musicLevelAt(MINUTE.candle)).toBe(1);
    expect(musicLevelAt(MINUTE.flameOut)).toBeLessThan(0.2);
    expect(musicLevelAt(MINUTE.darkEnd)).toBeLessThan(0.2);
    expect(musicLevelAt(MINUTE.rose)).toBeGreaterThan(musicLevelAt(MINUTE.darkEnd));
    expect(musicLevelAt(MINUTE.garden)).toBe(1);
  });
});
