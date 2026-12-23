// Her name in stars: layout, star budget, sampling, readability and the path of
// every star through the scene (docs/DESIGN.md §6, scene 2). Pure: masks come
// in as plain alpha arrays, so all of it is unit-tested without a browser.

export const STAR_CAP = { phone: 700, desktop: 1600, phoneLong: 1100, desktopLong: 2200 };
export const MIN_STARS_PER_GLYPH = 12;
export const MIN_IOU = 0.55;
const LONG_FROM = 12; // graphemes
const LONGEST = 40;

/** Seeded random numbers, so a layout is the same on every refresh. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function graphemes(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((s) => s.segment);
  }
  return Array.from(text);
}

const inkCount = (name) => graphemes(name).filter((g) => g.trim()).length;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Fold a value back into [lo, hi] like a mirror: clamping would stack every
// overshooting star on the same edge (a hard column of stars).
const reflect = (v, lo, hi) => {
  const w = hi - lo;
  let m = (v - lo) % (2 * w);
  if (m < 0) m += 2 * w;
  return lo + (m > w ? 2 * w - m : m);
};

/** The star cap: 700 / 1,600, rising to 1,100 / 2,200 for the longest names. */
export function starCap(name, phone) {
  const n = inkCount(name);
  const lo = phone ? STAR_CAP.phone : STAR_CAP.desktop;
  const hi = phone ? STAR_CAP.phoneLong : STAR_CAP.desktopLong;
  if (n <= LONG_FROM) return lo;
  return Math.round(lo + (hi - lo) * clamp((n - LONG_FROM) / (LONGEST - LONG_FROM), 0, 1));
}

/** One line, or two balanced lines split at a space, for names over 12 graphemes. */
export function wrapName(name, measure) {
  const text = name.trim();
  if (graphemes(text).length <= LONG_FROM || !text.includes(" ")) return [text];
  let best = [text];
  let bestWidth = Infinity;
  for (let i = text.indexOf(" "); i !== -1; i = text.indexOf(" ", i + 1)) {
    const a = text.slice(0, i).trim();
    const b = text.slice(i + 1).trim();
    const width = Math.max(measure(a), measure(b));
    if (a && b && width < bestWidth) {
      best = [a, b];
      bestWidth = width;
    }
  }
  return best;
}

/** Font size (px) so every line fits the box. measure(text) is the width at 100 px. */
export function fitName(lines, measure, { maxWidth, maxHeight, maxSize, lineHeight = 1.12 }) {
  const widest = Math.max(...lines.map((line) => measure(line)), 1);
  const byWidth = (maxWidth / widest) * 100;
  const byHeight = maxHeight / (lines.length * lineHeight);
  return Math.max(8, Math.floor(Math.min(byWidth, byHeight, maxSize)));
}

const INK = 128;

/**
 * Star targets on a jittered grid over the filled pixels of the name mask
 * ({ data: alpha per pixel, width, height }, 1 unit = 1 CSS px).
 * Spacing follows the budget, never denser than minStep.
 */
export function sampleTargets(mask, budget, rng, { minStep = 2.1 } = {}) {
  const { data, width, height } = mask;
  let ink = 0;
  for (let i = 0; i < data.length; i++) if (data[i] >= INK) ink++;
  if (!ink || budget <= 0) return { points: [], step: 0, ink };
  const step = Math.max(minStep, Math.sqrt(ink / budget));
  const points = [];
  for (let gy = step / 2; gy < height; gy += step) {
    for (let gx = step / 2; gx < width; gx += step) {
      const x = gx + (rng() - 0.5) * step * 0.5;
      const y = gy + (rng() - 0.5) * step * 0.5;
      const px = Math.round(x);
      const py = Math.round(y);
      if (px >= 0 && py >= 0 && px < width && py < height && data[py * width + px] >= INK) points.push({ x, y });
    }
  }
  // Too many: drop evenly at random until the budget holds.
  while (points.length > budget) points.splice(Math.floor(rng() * points.length), 1);
  return { points, step, ink };
}

/** Every glyph gets at least `min` stars, taken from filled pixels inside its box. */
export function topUpGlyphs(points, boxes, mask, rng, min = MIN_STARS_PER_GLYPH) {
  const { data, width } = mask;
  const out = points.slice();
  for (const box of boxes) {
    const inside = out.filter((p) => p.x >= box.x0 && p.x < box.x1 && p.y >= box.y0 && p.y < box.y1).length;
    let need = min - inside;
    for (let tries = 0; need > 0 && tries < 4000; tries++) {
      const x = box.x0 + rng() * (box.x1 - box.x0);
      const y = box.y0 + rng() * (box.y1 - box.y0);
      if (data[Math.floor(y) * width + Math.floor(x)] >= INK) {
        out.push({ x, y });
        need--;
      }
    }
  }
  return out;
}

const RADIUS_PER_STEP = 0.66;
export const MAX_RADIUS = { phone: 2.4, desktop: 3.2 };

/**
 * Back under the cap after topping up: drop random stars, but only from glyphs
 * that would still keep `min` stars.
 */
export function trimToCap(points, boxes, cap, rng, min = MIN_STARS_PER_GLYPH) {
  if (points.length <= cap) return points;
  const glyphOf = (p) => boxes.findIndex((b) => p.x >= b.x0 && p.x < b.x1 && p.y >= b.y0 && p.y < b.y1);
  const owner = points.map(glyphOf);
  const counts = boxes.map((_, i) => owner.filter((o) => o === i).length);
  const keep = points.map(() => true);
  let extra = points.length - cap;
  for (let tries = 0; extra > 0 && tries < points.length * 4; tries++) {
    const i = Math.floor(rng() * points.length);
    const g = owner[i];
    if (!keep[i] || (g >= 0 && counts[g] <= min)) continue;
    keep[i] = false;
    if (g >= 0) counts[g]--;
    extra--;
  }
  return points.filter((_, i) => keep[i]);
}

/** Drawn star radius: about 2/3 of the spacing, at least 1.6 px for long names. */
export function starRadius(step, long, maxRadius = MAX_RADIUS.phone) {
  const r = clamp(step * RADIUS_PER_STEP, 1, maxRadius);
  return long ? clamp(r, Math.min(1.6, maxRadius), maxRadius) : r;
}

/**
 * How much to shrink the name so its stars sit close enough to read: the
 * spacing the budget allows may not exceed what the largest star can cover.
 * Ink area grows with the square of the font size, hence the square root.
 */
export function densityScale(ink, budget, maxRadius) {
  if (!ink || !budget) return 1;
  const step = Math.sqrt(ink / budget);
  return Math.min(1, maxRadius / RADIUS_PER_STEP / step);
}

/**
 * Overlap of the stars with the text mask: |A∩B| / |A∪B|. Each star is a disc
 * of its own `r` (or `radius`): the drawn core, where the sprite is half bright.
 */
export function readability(points, radius, mask) {
  const { data, width, height } = mask;
  const stars = new Uint8Array(width * height);
  for (const p of points) {
    const r = p.r ?? radius;
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(p.x - r));
    const x1 = Math.min(width - 1, Math.ceil(p.x + r));
    const y0 = Math.max(0, Math.floor(p.y - r));
    const y1 = Math.min(height - 1, Math.ceil(p.y + r));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - p.x;
        const dy = y + 0.5 - p.y;
        if (dx * dx + dy * dy <= r2) stars[y * width + x] = 1;
      }
    }
  }
  let both = 0;
  let either = 0;
  for (let i = 0; i < stars.length; i++) {
    const text = data[i] >= INK;
    if (text && stars[i]) both++;
    if (text || stars[i]) either++;
  }
  return either ? both / either : 0;
}

/** Stars per glyph box (the smallest count is what the readability test checks). */
export function starsPerGlyph(points, boxes) {
  return boxes.map((b) => points.filter((p) => p.x >= b.x0 && p.x < b.x1 && p.y >= b.y0 && p.y < b.y1).length);
}

// ---------- The path of one star through the scene ----------

export const PHASE = { gatherEnd: 0.35, waveEnd: 0.46, riseStart: 0.72 };
const easeHeavy = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 2;
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Give every target a start in the open sky, a curved path, a delay (nearest
 * first) and a place to rise to. `stage` is { width, height }; `centre` the
 * name's centre; `span` its width, for the left-to-right twinkle.
 */
export function planStars(targets, stage, centre, span, rng) {
  const far = Math.hypot(stage.width, stage.height) || 1;
  return targets.map((t) => {
    const kind = rng();
    const size = kind < 0.65 ? 0.7 + rng() * 0.3 : kind < 0.96 ? 1 + rng() * 0.3 : 1.45 + rng() * 0.35;
    const sx = rng() * stage.width;
    const sy = rng() * stage.height;
    const dx = t.x - sx;
    const dy = t.y - sy;
    const dist = Math.hypot(dx, dy);
    const bend = (rng() < 0.5 ? -1 : 1) * (0.18 + rng() * 0.3) * dist;
    const out = (t.x - centre.x) / (span || 1);
    return {
      tx: t.x,
      ty: t.y,
      sx,
      sy,
      cx: (sx + t.x) / 2 + (-dy / (dist || 1)) * bend,
      cy: (sy + t.y) / 2 + (dx / (dist || 1)) * bend,
      delay: Math.min(0.45, (dist / far) * 0.5 + rng() * 0.08),
      // Where it settles as part of the sky: up and outward, but still on the
      // stage, so the name dissolves into stars instead of leaving the screen.
      fx: reflect(t.x + out * stage.width * (0.3 + rng() * 0.45) + (rng() - 0.5) * 80, stage.width * 0.03, stage.width * 0.97),
      fy: reflect(t.y - stage.height * (0.12 + rng() * 0.34), stage.height * 0.03, stage.height * 0.97),
      rise: rng() * 0.3,
      xn: clamp((t.x - (centre.x - span / 2)) / (span || 1), 0, 1),
      phase: rng() * Math.PI * 2,
      speed: 1.2 + rng() * 2.2,
      dim: 0.22 + rng() * 0.22,
      size,
      bright: 0.62 + rng() * 0.38,
      glint: size > 1.45,
      warm: rng() < 0.1,
    };
  });
}

/**
 * Where a star is at scene progress p (0..1): gathering on its curve, held in
 * the name (with the twinkle wave), or rising to settle, dim, in the sky.
 * Returns { x, y, alpha, scale } in stage pixels; `time` drives the soft twinkle.
 */
export function starAt(s, p, time = 0) {
  if (p < PHASE.gatherEnd) {
    const g = p / PHASE.gatherEnd;
    const u = easeHeavy(clamp((g - s.delay) / 0.55, 0, 1));
    const a = 1 - u;
    return {
      x: a * a * s.sx + 2 * a * u * s.cx + u * u * s.tx,
      y: a * a * s.sy + 2 * a * u * s.cy + u * u * s.ty,
      alpha: lerp(s.dim, s.bright, u),
      scale: lerp(0.55, 1, u) * s.size,
    };
  }
  if (p < PHASE.riseStart) {
    const twinkle = 0.86 + 0.14 * Math.sin(time * s.speed + s.phase);
    const c = ((p - PHASE.gatherEnd) / (PHASE.waveEnd - PHASE.gatherEnd)) * 1.5 - 0.25;
    // A gentle swell, not a flare: a bigger, brighter crowd of stars merges into
    // a white blob that hides the letter it passes.
    const wave = p < PHASE.waveEnd + 0.04 ? Math.exp(-(((s.xn - c) / 0.07) ** 2)) : 0;
    return { x: s.tx, y: s.ty, alpha: Math.min(1, s.bright * twinkle + wave * 0.3), scale: s.size * (1 + wave * 0.3) };
  }
  // Loosening and rising until the very end, settling as dim stars of the sky;
  // they leave with the stage in the hand-off (useNameStars fades them there).
  const r = (p - PHASE.riseStart) / (1 - PHASE.riseStart);
  const v = easeOut(clamp((r - s.rise) / 0.7, 0, 1));
  return {
    x: lerp(s.tx, s.fx, v),
    y: lerp(s.ty, s.fy, v * v * 0.6 + v * 0.4),
    alpha: lerp(s.bright, s.dim * 0.8, v),
    scale: lerp(1, 0.6, v) * s.size,
  };
}

/** The faint drawn name behind the stars during the hold (at most 0.2). */
export function ghostAlpha(name, p) {
  const n = inkCount(name);
  const devanagari = /[\u0900-\u097F]/.test(name);
  const peak = n > LONG_FROM ? 0.17 : devanagari ? 0.12 : 0.07;
  const inT = clamp((p - 0.3) / 0.1, 0, 1);
  const outT = 1 - clamp((p - PHASE.riseStart) / 0.08, 0, 1);
  return Math.min(0.2, peak) * inT * outT;
}
