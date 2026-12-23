// Name in stars maths (src/lib/particles.js) on synthetic masks. The real
// fonts are checked in the browser by tests/e2e/name-stars.spec.js.
import { test, expect } from "@playwright/test";
import {
  MAX_RADIUS,
  MIN_IOU,
  densityScale,
  fitName,
  ghostAlpha,
  graphemes,
  mulberry32,
  planStars,
  readability,
  sampleTargets,
  starAt,
  starCap,
  starRadius,
  starsPerGlyph,
  topUpGlyphs,
  wrapName,
} from "@/lib/particles";

const LONG = "Alexandrina Victoria Seraphina Montclair";
const width100 = (text) => graphemes(text).length * 55; // a fake font: 0.55 em per glyph

// A mask of solid "glyph" blocks with 6 px strokes, like a heavy display face.
function blockMask(glyphs, { w = 30, h = 44, gap = 8, stroke = 6 } = {}) {
  const width = glyphs * (w + gap);
  const height = h;
  const data = new Uint8Array(width * height);
  const boxes = [];
  for (let g = 0; g < glyphs; g++) {
    const x0 = g * (w + gap);
    boxes.push({ x0, x1: x0 + w, y0: 0, y1: h });
    for (let y = 0; y < h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const edge = x < x0 + stroke || x >= x0 + w - stroke || y < stroke || y >= h - stroke;
        if (edge) data[y * width + x] = 255;
      }
    }
  }
  return { mask: { data, width, height }, boxes };
}

test.describe("name in stars", () => {
  test("the star cap is 700 / 1,600 and rises only for long names", () => {
    expect(starCap("Ananya", true)).toBe(700);
    expect(starCap("Ananya", false)).toBe(1600);
    expect(starCap("अनन्या", true)).toBe(700);
    expect(starCap(LONG, true)).toBeLessThanOrEqual(1100);
    expect(starCap(LONG, true)).toBeGreaterThan(1000);
    expect(starCap(LONG, false)).toBeLessThanOrEqual(2200);
  });

  test("long names wrap at a space into two balanced lines", () => {
    expect(wrapName("Ananya", width100)).toEqual(["Ananya"]);
    expect(wrapName("अनन्या", width100)).toEqual(["अनन्या"]);
    const lines = wrapName(LONG, width100);
    expect(lines).toHaveLength(2);
    expect(lines.join(" ")).toBe(LONG);
    expect(Math.abs(lines[0].length - lines[1].length)).toBeLessThanOrEqual(4);
  });

  test("the name fits its box", () => {
    const lines = wrapName(LONG, width100);
    const size = fitName(lines, width100, { maxWidth: 310, maxHeight: 280, maxSize: 200 });
    for (const line of lines) expect((width100(line) * size) / 100).toBeLessThanOrEqual(310);
    expect(lines.length * size * 1.12).toBeLessThanOrEqual(280);
  });

  test("sampling stays inside the ink, under the budget, and every glyph gets 12 stars", () => {
    const { mask, boxes } = blockMask(36, { w: 14, h: 26, gap: 4, stroke: 4 });
    const rng = mulberry32(7);
    const { points, step } = sampleTargets(mask, 1100, rng);
    expect(points.length).toBeLessThanOrEqual(1100);
    for (const p of points) expect(mask.data[Math.round(p.y) * mask.width + Math.round(p.x)]).toBe(255);
    const topped = topUpGlyphs(points, boxes, mask, rng);
    expect(Math.min(...starsPerGlyph(topped, boxes))).toBeGreaterThanOrEqual(12);
    expect(step).toBeGreaterThan(0);
  });

  test("stars cover the text well enough to read (IoU ≥ 0.55)", () => {
    for (const [mask, budget, long, maxR] of [
      [blockMask(6).mask, 700, false, MAX_RADIUS.phone],
      [blockMask(36, { w: 14, h: 26, gap: 4, stroke: 4 }).mask, 1100, true, MAX_RADIUS.phone],
      [blockMask(6, { w: 60, h: 90, gap: 14, stroke: 12 }).mask, 1600, false, MAX_RADIUS.desktop],
    ]) {
      const { points, step } = sampleTargets(mask, budget, mulberry32(3));
      expect(readability(points, starRadius(step, long, maxR), mask)).toBeGreaterThanOrEqual(MIN_IOU);
    }
  });

  test("a name too big for its stars is shrunk until they can cover it", () => {
    expect(densityScale(9000, 700, MAX_RADIUS.phone)).toBe(1);
    const scale = densityScale(90000, 2200, MAX_RADIUS.desktop);
    expect(scale).toBeLessThan(1);
    // After shrinking, the spacing is one the largest star covers.
    const step = Math.sqrt((90000 * scale * scale) / 2200);
    expect(starRadius(step, true, MAX_RADIUS.desktop)).toBeCloseTo(MAX_RADIUS.desktop, 6);
    expect(step * 0.66).toBeLessThanOrEqual(MAX_RADIUS.desktop + 1e-9);
  });

  test("a star starts in the sky, holds in the name and fades into the sky field", () => {
    const rng = mulberry32(1);
    const [s] = planStars([{ x: 200, y: 300 }], { width: 390, height: 844 }, { x: 195, y: 300 }, 300, rng);
    const start = starAt(s, 0);
    expect(start.x).toBeCloseTo(s.sx, 6);
    expect(start.alpha).toBeLessThan(0.5);
    const held = starAt(s, 0.55);
    expect(held.x).toBe(200);
    expect(held.y).toBe(300);
    // At the end it has settled as a dim star of the sky, higher up but still on
    // the stage (the name dissolves into the sky instead of leaving the screen).
    const end = starAt(s, 1);
    expect(end.alpha).toBeLessThanOrEqual(s.dim);
    expect(end.y).toBeLessThan(300);
    expect(end.y).toBeGreaterThan(0);
    expect(end.x).toBeGreaterThan(0);
    expect(end.x).toBeLessThan(390);
  });

  test("the ghost name stays faint (at most 0.2) and only shows during the hold", () => {
    for (const name of ["Ananya", "अनन्या", LONG]) {
      expect(ghostAlpha(name, 0.1)).toBe(0);
      expect(ghostAlpha(name, 0.55)).toBeGreaterThan(0);
      expect(ghostAlpha(name, 0.55)).toBeLessThanOrEqual(0.2);
      expect(ghostAlpha(name, 0.95)).toBe(0);
    }
  });
});
