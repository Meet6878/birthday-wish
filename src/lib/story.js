// Story time: which scenes exist, how tall they are, and how scroll maps to the
// night's clock and sky. Pure (no DOM, no React) so it is unit-tested directly.
// Story minutes count from midnight: 0 = 12:00 AM, 330 = 5:30 AM, 400 = 6:40 AM.

import { mixHex } from "@/lib/color";

export const MINUTE = {
  name: 0,
  photos: 60,
  lanterns: 150,
  letter: 240,
  candle: 330,
  flameOut: 344,
  darkEnd: 346,
  rose: 350,
  garden: 370,
  end: 400,
};

/** Sky colour stops, keyed to story time (docs/DESIGN.md §1). */
export const SKY_STOPS = [
  { minute: 0, hex: "#0c1226" }, // ink
  { minute: 150, hex: "#1b2b4b" }, // deep
  { minute: MINUTE.candle, hex: "#2c4163" }, // predawn
  { minute: MINUTE.darkEnd, hex: "#2c4163" }, // predawn holds until the dark hold ends
  { minute: MINUTE.rose, hex: "#c98a8f" }, // rose
  { minute: 360, hex: "#f3b98d" }, // peach
  { minute: MINUTE.garden, hex: "#fbe9c9" }, // morning
];

/** One solid layer per distinct colour, bottom to top. */
export const SKY_LAYERS = [...new Set(SKY_STOPS.map((s) => s.hex))];

export const NIGHT_GLOW = { hex: "#f4ede0", alpha: 0.08 };
const HORIZON_LEAD_MAX = 5; // story minutes
const HORIZON_LEAD_RAMP = 10; // minutes after the dark hold to reach the full lead

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function stopSegment(minute) {
  const stops = SKY_STOPS;
  if (minute <= stops[0].minute) return { a: stops[0], b: stops[0], t: 0 };
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (minute < b.minute) return { a, b, t: (minute - a.minute) / (b.minute - a.minute) };
  }
  const last = stops[stops.length - 1];
  return { a: last, b: last, t: 0 };
}

export function colourAt(minute) {
  const { a, b, t } = stopSegment(minute);
  return mixHex(a.hex, b.hex, t);
}

/** How far the horizon runs ahead of the top: zero until the dark hold ends, then growing. */
export function horizonLead(minute) {
  if (minute <= MINUTE.darkEnd) return 0;
  return Math.min(HORIZON_LEAD_MAX, ((minute - MINUTE.darkEnd) / HORIZON_LEAD_RAMP) * HORIZON_LEAD_MAX);
}

/** Faint lighter horizon at night, fading to nothing by 5:30. */
export function nightGlow(minute) {
  if (minute <= 150) return 1;
  if (minute >= MINUTE.candle) return 0;
  return 1 - (minute - 150) / (MINUTE.candle - 150);
}

export function skyAt(minute) {
  const top = colourAt(minute);
  const horizon =
    minute <= MINUTE.darkEnd
      ? mixHex(top, NIGHT_GLOW.hex, NIGHT_GLOW.alpha * nightGlow(minute))
      : colourAt(minute + horizonLead(minute));
  return { top, horizon };
}

function layerOpacities(minute) {
  const { a, b, t } = stopSegment(minute);
  const ia = SKY_LAYERS.indexOf(a.hex);
  const ib = SKY_LAYERS.indexOf(b.hex);
  return SKY_LAYERS.map((_, i) => (i === ia ? 1 : i === ib ? t : 0));
}

/** Opacity of every sky layer. Compositing them reproduces skyAt() exactly. */
export function skyLayers(minute) {
  const horizonOn = minute > MINUTE.darkEnd;
  return {
    top: layerOpacities(minute),
    glow: nightGlow(minute),
    horizonOn,
    horizon: layerOpacities(horizonOn ? minute + horizonLead(minute) : minute),
  };
}

/** 'light' text up to the flame going out, none until rose, then 'dark'. */
export function textModeAt(minute) {
  if (minute < MINUTE.flameOut) return "light";
  if (minute < MINUTE.rose) return "none";
  return "dark";
}

export function formatClock(minute, locked = false) {
  if (locked) return "11:59 PM";
  const total = Math.max(0, Math.floor(minute + 1e-6));
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// ---------- Scenes and heights (docs/DESIGN.md §5) ----------

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function estimateLetterLines(letter) {
  if (!letter || !letter.trim()) return 0;
  const body = letter
    .split("\n")
    .reduce((sum, para) => sum + Math.max(1, Math.ceil(para.trim().length / 38)), 0);
  return body + 3; // greeting, gap, sign-off
}

const SCENE_START = {
  gate: MINUTE.name,
  name: MINUTE.name,
  photos: MINUTE.photos,
  lanterns: MINUTE.lanterns,
  letter: MINUTE.letter,
  candle: MINUTE.candle,
  garden: MINUTE.garden,
};

/** Present scenes in order, each with its height (svh) and minute keys. */
export function buildStory(wish) {
  const on = wish.scenes || {};
  const present = [
    { id: "gate", heightSvh: 150 },
    { id: "name", heightSvh: 350 },
    on.photos && { id: "photos", heightSvh: 100 + clamp(55 * wish.photos.length, 150, 800) },
    on.lanterns && { id: "lanterns", heightSvh: 100 + clamp(45 * wish.reasons.length, 150, 450) },
    on.letter && { id: "letter", heightSvh: 100 + clamp(6 * estimateLetterLines(wish.letter), 150, 600) },
    on.candle
      ? { id: "candle", heightSvh: 400, mode: "candle" }
      : { id: "candle", heightSvh: 200, mode: "bridge" },
    { id: "garden", heightSvh: 300 },
  ].filter(Boolean);

  const scenes = present.map((scene, i) => {
    const start = SCENE_START[scene.id];
    const next = present[i + 1];
    let keys;
    if (scene.id === "gate") keys = [[0, 0], [1, 0]];
    else if (scene.mode === "candle")
      keys = [[0, MINUTE.candle], [0.5, MINUTE.flameOut], [0.58, MINUTE.darkEnd], [1, MINUTE.garden]];
    else if (scene.mode === "bridge")
      keys = [[0, MINUTE.candle], [0.25, MINUTE.darkEnd], [1, MINUTE.garden]];
    else if (scene.id === "garden") keys = [[0, MINUTE.garden], [1, MINUTE.end]];
    else keys = [[0, start], [1, SCENE_START[next.id]]];
    return { ...scene, keys };
  });

  return { scenes, totalSvh: scenes.reduce((sum, s) => sum + s.heightSvh, 0) };
}

// ---------- Scroll ↔ story time ----------

export function interpolateKeys(keys, local) {
  if (local <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [p1, m1] = keys[i];
    if (local <= p1) {
      const [p0, m0] = keys[i - 1];
      return m0 + ((local - p0) / (p1 - p0)) * (m1 - m0);
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Turn measured section boxes into scroll metrics. `top` is where a scene's
 * time starts (scroll y); `sectionTop` is where its section really is.
 * Motion: a scene is active while its sticky stage is stuck (height − stage),
 * then one stage height of hand-off. The last scene ends where scrolling ends,
 * measured with the largest viewport (lvh), so the phone's address bar can
 * never leave the story short of 6:40.
 * Reduced motion: no sticky and no hand-off. A reading line slides from the top
 * of the screen (page top) to the bottom (page end), so every section,
 * including the last, is crossed completely: y maps linearly by scrollable/total.
 */
export function metricsFromRects(rects, scenes, stageHeight, reduced, viewportHeight = stageHeight) {
  const first = rects[0]?.top ?? 0;
  const last = rects[rects.length - 1];
  const total = last ? last.top + last.height - first : 0;
  const maxScroll = Math.max(0, total - viewportHeight);
  const k = reduced && total > 0 && maxScroll > 0 ? maxScroll / total : 1;

  return rects.map((r, i) => {
    const isLast = i === rects.length - 1;
    const base = {
      id: scenes[i].id,
      keys: scenes[i].keys,
      sectionTop: r.top,
      height: r.height,
    };
    if (reduced) {
      return { ...base, top: first + (r.top - first) * k, activeLength: r.height * k, handoffLength: 0 };
    }
    let activeLength = Math.max(0, r.height - stageHeight);
    if (isLast) activeLength = Math.max(1, Math.min(activeLength, first + maxScroll - r.top));
    return { ...base, top: r.top, activeLength, handoffLength: isLast ? 0 : stageHeight };
  });
}

function sceneIndexAt(y, metrics) {
  let i = metrics.length - 1;
  while (i > 0 && y < metrics[i].top) i--;
  return i;
}

function localAt(y, m) {
  if (m.activeLength <= 0) return y >= m.top ? 1 : 0;
  return clamp01((y - m.top) / m.activeLength);
}

export function minuteAt(y, metrics) {
  if (!metrics.length) return 0;
  const m = metrics[sceneIndexAt(y, metrics)];
  return interpolateKeys(m.keys, localAt(y, m));
}

/** Where she is in the story, independent of pixel sizes. */
export function positionAt(y, metrics) {
  if (!metrics.length) return { index: 0, id: "gate", local: 0, handoff: 0 };
  const index = sceneIndexAt(y, metrics);
  const m = metrics[index];
  const past = y - m.top - m.activeLength;
  const handoff = past > 0 && m.handoffLength > 0 ? clamp01(past / m.handoffLength) : 0;
  return { index, id: m.id, local: localAt(y, m), handoff };
}

export function scrollForPosition(pos, metrics) {
  const m = metrics[Math.min(pos.index, metrics.length - 1)];
  if (!m) return 0;
  return m.top + pos.local * m.activeLength + pos.handoff * m.handoffLength;
}

/**
 * Scroll length of a scene's timeline, matching the clock's metrics above.
 * The last scene ends where scrolling really ends with the largest viewport
 * (height − lvh), so on a phone everything has finished, and the clock reads
 * 6:40, at the true bottom of the page with the address bar shown or hidden.
 */
export function sceneScrollLength(sectionHeight, stageHeight, largestViewport, isLast) {
  const active = Math.max(1, sectionHeight - stageHeight);
  if (!isLast) return active;
  return Math.max(1, Math.min(active, sectionHeight - Math.max(stageHeight, largestViewport)));
}
