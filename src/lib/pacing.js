// Scroll plans for the three middle scenes (docs/DESIGN.md §5). Pure: story.js
// takes the section heights from here and each scene builds its timeline from
// the same plan, so a height and its motion can never disagree.
// Lengths are in svh of scroll (the stage's 100 svh is added by story.js);
// plan positions are shares (0..1) of the scene's scroll.
//
// Reading model: a normal scroll is one screen every 5 seconds, and she reads
// about 24 characters a second (240 words a minute) after half a second to find
// the words. Anything that closes as she scrolls (a lantern's reason) stays fully
// open for at least that long at a normal scroll.

export const NORMAL_SCROLL = 0.2; // screens a second
export const READ_CPS = 24;
export const READ_SETTLE_S = 0.5;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Scroll (svh) a normal scroll covers while she reads `chars` characters. */
export function readingSvh(chars) {
  return 100 * NORMAL_SCROLL * (READ_SETTLE_S + chars / READ_CPS);
}

// ---------- Photo line ----------

export const PHOTO = { perPrintSvh: 60, minSvh: 150, maxSvh: 900, introSvh: 30, stillSvh: 30, dwell: 0.8 };

export function photoScrollSvh(count) {
  return clamp(PHOTO.perPrintSvh * count, PHOTO.minSvh, PHOTO.maxSvh);
}

/**
 * Each print travels in, rests at the centre (`arrive` to `leave`, where it
 * develops and its bulb lights) and moves on. A rest is `dwell` × a move.
 * The first print slides to the centre during the intro (the string is
 * already there); the lit line rests at the end.
 */
export function photoPlan(count) {
  const total = photoScrollSvh(count);
  const intro = Math.min(PHOTO.introSvh, total * 0.2);
  const still = Math.min(PHOTO.stillSvh, total * 0.14);
  const rest = total - intro - still;
  const move = count > 1 ? rest / (count - 1 + count * PHOTO.dwell) : 0;
  const dwell = count > 1 ? move * PHOTO.dwell : rest;
  const prints = Array.from({ length: count }, (_, i) => {
    const arrive = intro + i * (dwell + move);
    return { arrive: arrive / total, leave: (arrive + dwell) / total };
  });
  return { scrollSvh: total, intro: intro / total, move: move / total, prints };
}

// ---------- Lanterns ----------

export const LANTERN = { riseSvh: 36, unrollSvh: 12, rollUpSvh: 10, floatSvh: 30, stillSvh: 40, minOpenSvh: 50 };

export function lanternOpenSvh(reason) {
  return Math.max(LANTERN.minOpenSvh, readingSvh(reason.length));
}

/**
 * One lantern after another: rise, unroll, stay open while she reads, roll up,
 * float up into the sky. The next lantern rises while the last one floats away,
 * so only one reason is ever open.
 */
export function lanternPlan(reasons) {
  const items = [];
  let t = 0;
  for (const reason of reasons) {
    const rise = [t, t + LANTERN.riseSvh];
    const unroll = [rise[1], rise[1] + LANTERN.unrollSvh];
    const open = [unroll[1], unroll[1] + lanternOpenSvh(reason)];
    const rollUp = [open[1], open[1] + LANTERN.rollUpSvh];
    const float = [rollUp[1], rollUp[1] + LANTERN.floatSvh];
    items.push({ rise, unroll, open, rollUp, float });
    t = rollUp[1];
  }
  const last = items[items.length - 1];
  const total = Math.ceil((last ? last.float[1] : 0) + LANTERN.stillSvh);
  const share = ([a, b]) => [a / total, b / total];
  return {
    scrollSvh: total,
    lanterns: items.map((item) => Object.fromEntries(Object.entries(item).map(([k, span]) => [k, share(span)]))),
  };
}

// ---------- Letter ----------

export const LETTER = { unfoldSvh: 34, perLineSvh: 8, endSvh: 50, flourishSvh: 16, minSvh: 150, maxSvh: 760, charsPerLine: 38 };

/** Rough line count for a phone-width page: greeting, body lines, sign-off or flourish. */
export function estimateLetterLines(letter) {
  if (!letter || !letter.trim()) return 0;
  const body = letter
    .split("\n")
    .reduce((sum, para) => sum + Math.max(1, Math.ceil(para.trim().length / LETTER.charsPerLine)), 0);
  return body + 3; // greeting, gap, sign-off
}

/**
 * The page unfolds, the lines ink in one by one (weighted by length at run
 * time, inside `ink`), the ending draws (`flourish`), then a still beat.
 */
export function letterPlan(letter) {
  const lines = estimateLetterLines(letter);
  const total = Math.ceil(clamp(LETTER.unfoldSvh + lines * LETTER.perLineSvh + LETTER.endSvh, LETTER.minSvh, LETTER.maxSvh));
  const inkEnd = total - LETTER.endSvh;
  return {
    scrollSvh: total,
    lines,
    unfold: [0, LETTER.unfoldSvh / total],
    ink: [LETTER.unfoldSvh / total, inkEnd / total],
    flourish: [inkEnd / total, (inkEnd + LETTER.flourishSvh) / total],
  };
}
