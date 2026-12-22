// Story time, sky and scroll mapping (src/lib/story.js). No browser needed.
import { test, expect } from "@playwright/test";
import {
  MINUTE,
  SKY_LAYERS,
  NIGHT_GLOW,
  buildStory,
  colourAt,
  formatClock,
  horizonLead,
  metricsFromRects,
  minuteAt,
  positionAt,
  sceneScrollLength,
  scrollForPosition,
  skyAt,
  skyLayers,
  textModeAt,
} from "@/lib/story";
import { hexToRgb, luminance, mixHex } from "@/lib/color";
import { buildPublicWish } from "@/lib/public-wish";
import { getDemoWish } from "@/data/demo-variants";

const NOW = Date.parse("2026-12-22T18:00:00Z");
const PREDAWN = "#2c4163";
const story = (variant) => buildStory(buildPublicWish(getDemoWish(variant), NOW));
const ids = (s) => s.scenes.map((scene) => scene.mode ?? scene.id);

// Composite the layer opacities the way the DOM stacks them (bottom to top).
function composite(opacities, base = SKY_LAYERS[0]) {
  return opacities.reduce((acc, alpha, i) => (alpha > 0 ? mixHex(acc, SKY_LAYERS[i], alpha) : acc), base);
}
const channelGap = (a, b) => Math.max(...hexToRgb(a).map((v, i) => Math.abs(v - hexToRgb(b)[i])));

test.describe("A: the sky holds at predawn until the dark hold ends", () => {
  test("top and horizon are exactly predawn from 5:30 to 5:46", () => {
    for (let m = MINUTE.candle; m <= MINUTE.darkEnd; m += 0.25) {
      const { top, horizon } = skyAt(m);
      expect(top, `top at ${m}`).toBe(PREDAWN);
      expect(horizon, `horizon at ${m}`).toBe(PREDAWN);
    }
  });

  test("the horizon lead is zero until 5:46, then grows to 5 minutes by 5:56", () => {
    for (let m = 0; m <= MINUTE.darkEnd; m += 1) expect(horizonLead(m)).toBe(0);
    expect(horizonLead(MINUTE.darkEnd + 1)).toBeCloseTo(0.5, 6);
    expect(horizonLead(351)).toBeCloseTo(2.5, 6);
    expect(horizonLead(356)).toBeCloseTo(5, 6);
    expect(horizonLead(380)).toBe(5);
    let previous = 0;
    for (let m = MINUTE.darkEnd; m <= 360; m += 0.5) {
      expect(horizonLead(m)).toBeGreaterThanOrEqual(previous);
      previous = horizonLead(m);
    }
  });

  test("nothing brightens before the flame is out; dawn starts right after 5:46", () => {
    const predawnLum = luminance(PREDAWN);
    for (let m = 300; m <= MINUTE.darkEnd; m += 0.5) {
      expect(luminance(skyAt(m).top)).toBeLessThanOrEqual(predawnLum + 1e-9);
      expect(luminance(skyAt(m).horizon)).toBeLessThanOrEqual(luminance(mixHex(PREDAWN, NIGHT_GLOW.hex, NIGHT_GLOW.alpha)) + 1e-9);
    }
    expect(luminance(skyAt(MINUTE.darkEnd + 0.5).top)).toBeGreaterThan(predawnLum);
    expect(luminance(skyAt(MINUTE.darkEnd + 0.5).horizon)).toBeGreaterThan(luminance(skyAt(MINUTE.darkEnd + 0.5).top));
  });

  test("the night glow is gone by 5:30", () => {
    expect(skyLayers(MINUTE.candle).glow).toBe(0);
    expect(skyLayers(100).glow).toBe(1);
    expect(skyLayers(240).glow).toBeCloseTo(0.5, 6);
  });
});

test("the layer stack reproduces skyAt() at every minute", () => {
  for (let m = 0; m <= MINUTE.end; m += 0.5) {
    const layers = skyLayers(m);
    expect(channelGap(composite(layers.top), skyAt(m).top), `top at ${m}`).toBeLessThanOrEqual(1);
    if (layers.horizonOn) {
      expect(channelGap(composite(layers.horizon), skyAt(m).horizon), `horizon at ${m}`).toBeLessThanOrEqual(1);
    }
  }
  expect(colourAt(0)).toBe("#0c1226");
  expect(colourAt(MINUTE.garden)).toBe("#fbe9c9");
  expect(colourAt(500)).toBe("#fbe9c9");
});

test("text mode: light, then none from 5:44 to 5:50, then dark", () => {
  expect(textModeAt(0)).toBe("light");
  expect(textModeAt(343.99)).toBe("light");
  expect(textModeAt(MINUTE.flameOut)).toBe("none");
  expect(textModeAt(349.99)).toBe("none");
  expect(textModeAt(MINUTE.rose)).toBe("dark");
  expect(textModeAt(MINUTE.end)).toBe("dark");
});

test("clock text", () => {
  expect(formatClock(0, true)).toBe("11:59 PM");
  expect(formatClock(0)).toBe("12:00 AM");
  expect(formatClock(59.99)).toBe("12:59 AM");
  expect(formatClock(60)).toBe("1:00 AM");
  expect(formatClock(330)).toBe("5:30 AM");
  expect(formatClock(400)).toBe("6:40 AM");
});

test.describe("scenes and heights", () => {
  test("the normal demo has every scene at its DESIGN.md §5 height", () => {
    const s = story("default");
    expect(ids(s)).toEqual(["gate", "name", "photos", "lanterns", "letter", "candle", "garden"]);
    const h = Object.fromEntries(s.scenes.map((scene) => [scene.id, scene.heightSvh]));
    expect(h).toMatchObject({ gate: 150, name: 350, photos: 100 + 8 * 55, lanterns: 100 + 5 * 45, candle: 400, garden: 300 });
    expect(h.letter).toBeGreaterThanOrEqual(250);
    expect(h.letter).toBeLessThanOrEqual(700);
  });

  test("photo heights clamp for 1 and 15 photos", () => {
    expect(story("one-photo").scenes.find((x) => x.id === "photos").heightSvh).toBe(250);
    // 15 × 55 = 825 is over the 800 cap.
    expect(story("fifteen-photos").scenes.find((x) => x.id === "photos").heightSvh).toBe(900);
  });

  test("skipped scenes fold into the previous one, so the clock never jumps", () => {
    const keysOf = (s, id) => s.scenes.find((x) => x.id === id).keys;
    expect(ids(story("no-reasons"))).toEqual(["gate", "name", "photos", "letter", "candle", "garden"]);
    expect(keysOf(story("no-reasons"), "photos")).toEqual([[0, 60], [1, 240]]);
    expect(ids(story("no-letter"))).toEqual(["gate", "name", "photos", "lanterns", "candle", "garden"]);
    expect(keysOf(story("no-letter"), "lanterns")).toEqual([[0, 150], [1, 330]]);
    expect(ids(story("empty"))).toEqual(["gate", "name", "photos", "candle", "garden"]);
    expect(ids(story("candle-off"))).toEqual(["gate", "name", "photos", "lanterns", "letter", "bridge", "garden"]);
    expect(ids(story("all-off"))).toEqual(["gate", "name", "bridge", "garden"]);
    expect(keysOf(story("all-off"), "name")).toEqual([[0, 0], [1, 330]]);
  });

  test("every story runs continuously from midnight to 6:40", () => {
    for (const variant of ["default", "empty", "no-reasons", "no-letter", "candle-off", "all-off", "one-photo"]) {
      const { scenes } = story(variant);
      for (let i = 1; i < scenes.length; i++) {
        const endOfPrev = scenes[i - 1].keys.at(-1)[1];
        expect(scenes[i].keys[0][1], `${variant}: ${scenes[i].id}`).toBe(endOfPrev);
      }
      expect(scenes.at(-1).keys.at(-1)[1]).toBe(MINUTE.end);
    }
  });

  test("the candle and the bridge both hold predawn until 5:46", () => {
    const candle = story("default").scenes.find((x) => x.id === "candle");
    expect(candle.keys).toEqual([[0, 330], [0.5, 344], [0.58, 346], [1, 370]]);
    const bridge = story("candle-off").scenes.find((x) => x.id === "candle");
    expect(bridge.keys).toEqual([[0, 330], [0.25, 346], [1, 370]]);
  });
});

test.describe("scroll ↔ story time", () => {
  const STAGE = 844;
  const rectsFor = (scenes, stage, reduced) => {
    let top = 0;
    return scenes.map((scene) => {
      const height = reduced ? stage * 1.2 : (scene.heightSvh / 100) * stage;
      const rect = { top, height };
      top += height;
      return rect;
    });
  };

  for (const reduced of [false, true]) {
    test(`minuteAt is continuous and never goes backwards (${reduced ? "reduced" : "motion"})`, () => {
      const { scenes } = story("default");
      const rects = rectsFor(scenes, STAGE, reduced);
      const metrics = metricsFromRects(rects, scenes, STAGE, reduced);
      const maxScroll = rects.at(-1).top + rects.at(-1).height - STAGE;
      let previous = minuteAt(0, metrics);
      for (let y = 0; y <= maxScroll; y += 4) {
        const m = minuteAt(y, metrics);
        expect(m).toBeGreaterThanOrEqual(previous - 1e-9);
        expect(m - previous, `jump at y=${y}`).toBeLessThan(2);
        previous = m;
      }
      // The very bottom of the page is 6:40, in both modes.
      expect(minuteAt(maxScroll, metrics)).toBeCloseTo(MINUTE.end, 6);
    });
  }

  test("time holds during the one-screen hand-off between scenes", () => {
    const { scenes } = story("default");
    const metrics = metricsFromRects(rectsFor(scenes, STAGE, false), scenes, STAGE, false);
    const name = metrics[1];
    const start = name.top + name.activeLength;
    expect(minuteAt(start, metrics)).toBe(60);
    expect(minuteAt(start + STAGE / 2, metrics)).toBe(60);
    expect(positionAt(start + STAGE / 2, metrics)).toMatchObject({ id: "name", local: 1, handoff: 0.5 });
  });

  test("reduced motion: each whole section is crossed, with no hand-off", () => {
    const { scenes } = story("default");
    const rects = rectsFor(scenes, STAGE, true);
    const metrics = metricsFromRects(rects, scenes, STAGE, true);
    const total = rects.at(-1).top + rects.at(-1).height;
    const k = (total - STAGE) / total;
    metrics.forEach((m, i) => {
      expect(m.sectionTop).toBe(rects[i].top);
      expect(m.top).toBeCloseTo(rects[i].top * k, 6);
      expect(m.activeLength).toBeCloseTo(m.height * k, 6);
      expect(m.handoffLength).toBe(0);
    });
  });

  test("motion: a taller largest viewport (address bar hidden) still reaches 6:40", () => {
    const { scenes } = story("default");
    const rects = rectsFor(scenes, STAGE, false);
    const lvh = STAGE + 80;
    const metrics = metricsFromRects(rects, scenes, STAGE, false, lvh);
    const maxScroll = rects.at(-1).top + rects.at(-1).height - lvh;
    expect(minuteAt(maxScroll, metrics)).toBeCloseTo(MINUTE.end, 6);
    expect(metrics.at(-1).activeLength).toBe(rects.at(-1).height - lvh);
  });

  test("the last scene's timeline ends at the true bottom, like the clock", () => {
    const { scenes } = story("default");
    for (const lvh of [STAGE, STAGE + 80, STAGE + 160]) {
      const rects = rectsFor(scenes, STAGE, false);
      const metrics = metricsFromRects(rects, scenes, STAGE, false, lvh);
      const last = rects.at(-1);
      const length = sceneScrollLength(last.height, STAGE, lvh, true);
      // The timeline and the clock finish at the same scroll position...
      expect(length).toBeCloseTo(metrics.at(-1).activeLength, 6);
      // ...which is reachable with the address bar shown or hidden.
      expect(last.top + length).toBeLessThanOrEqual(last.top + last.height - lvh + 1e-6);
    }
    // Other scenes keep their full sticky length.
    expect(sceneScrollLength(3500, 844, 924, false)).toBe(3500 - 844);
  });

  test("a position survives a change of screen size (rotation)", () => {
    const { scenes } = story("default");
    const portrait = metricsFromRects(rectsFor(scenes, 844, false), scenes, 844, false);
    const landscape = metricsFromRects(rectsFor(scenes, 390, false), scenes, 390, false);
    for (const y of [0, 900, 3000, 6100, 9000, 14000, 16500]) {
      const pos = positionAt(y, portrait);
      const y2 = scrollForPosition(pos, landscape);
      const after = positionAt(y2, landscape);
      expect(after.id).toBe(pos.id);
      expect(after.local).toBeCloseTo(pos.local, 6);
      expect(after.handoff).toBeCloseTo(pos.handoff, 6);
      expect(minuteAt(y2, landscape)).toBeCloseTo(minuteAt(y, portrait), 6);
    }
  });
});
