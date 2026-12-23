// buildPublicWish(): the only shape of wish data that reaches the browser
// (docs/ARCHITECTURE.md §3). Fills defaults, works out age and flowers, and
// decides which scenes are present. Pure: used by the server and the preview.

import { COPY, SHARED_COPY, fillCopy, RELATIONSHIPS } from "@/data/default-copy";
import { THEMES, DEFAULT_THEME } from "@/data/themes";

const DEFAULT_ZONE = "Asia/Kolkata";
const DAY_MS = 86_400_000;
const NO_AGE_FLOWERS = 24;

function ymdInZone(ms, timeZone) {
  let zone = timeZone || DEFAULT_ZONE;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: zone });
  } catch {
    zone = DEFAULT_ZONE;
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dayNumber = (y, m, d) => Date.UTC(y, m - 1, d) / DAY_MS;

/**
 * Age at the occurrence of her birthday nearest the reference date, so the
 * page reads right a few days early or late. 29 Feb falls on 28 Feb in
 * non-leap years. Returns null when the birth date is missing or invalid.
 */
export function computeAge(birthDate, refMs, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate || "");
  if (!match) return null;
  const [by, bm, bd] = match.slice(1).map(Number);
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31) return null;
  const ref = ymdInZone(refMs, timeZone);
  const refDay = dayNumber(ref.y, ref.m, ref.d);
  let best = null;
  for (const year of [ref.y - 1, ref.y, ref.y + 1]) {
    const day = bm === 2 && bd === 29 && !isLeap(year) ? 28 : bd;
    const distance = Math.abs(dayNumber(year, bm, day) - refDay);
    if (!best || distance < best.distance) best = { year, distance };
  }
  return best.year - by;
}

const trimmed = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * The age to show, or null. `ageMode`: from the birth date, typed by the admin
 * (the age she is turning), or hidden. Older documents used `showAge: false`.
 */
export function resolveAge(wish, nowMs) {
  const mode = wish.ageMode || (wish.showAge === false ? "hidden" : "birthDate");
  let raw = null;
  if (mode === "typed") raw = Number.isInteger(wish.ageYears) ? wish.ageYears : null;
  else if (mode === "birthDate") {
    const refMs = wish.unlockAt ? Date.parse(wish.unlockAt) : nowMs;
    raw = computeAge(wish.birthDate, Number.isFinite(refMs) ? refMs : nowMs, wish.unlockTimeZone);
  }
  return raw !== null && raw >= 1 && raw <= 60 ? raw : null;
}

export function buildPublicWish(wish, nowMs) {
  const relationship = RELATIONSHIPS.includes(wish.relationship) ? wish.relationship : "crush";
  const copy = COPY[relationship];
  const name = trimmed(wish.name);
  const nickname = trimmed(wish.nickname);
  const displayName = nickname || name;

  const age = resolveAge(wish, nowMs);
  const flowerCount = age ?? NO_AGE_FLOWERS;
  // The admin's own wording where given ("" means the default), tokens filled the same way.
  const own = wish.texts || {};
  const pick = (key, fallback) => trimmed(own[key]) || fallback;

  const senderName = trimmed(wish.senderName);
  const at = ["start", "end"].includes(wish.revealSender) ? wish.revealSender : null;
  const sender = senderName && at ? { name: senderName, at } : null;

  const photos = (wish.photos || []).map((p) => ({
    url: p.url,
    width: p.width,
    height: p.height,
    caption: trimmed(p.caption),
    date: trimmed(p.date),
    focalPoint: p.focalPoint || { x: 0.5, y: 0.5 },
  }));
  const reasons = (wish.reasons || []).map(trimmed).filter(Boolean);
  const letter = trimmed(wish.letter) ? wish.letter.replace(/^\s*\n|\s+$/g, "") : "";

  const digits = (wish.replyWhatsApp || "").replace(/\D/g, "");
  const vars = { name: displayName, age: age ?? "", sender: senderName };
  const reply =
    digits.length >= 8 && digits.length <= 15
      ? { url: `https://wa.me/${digits}?text=${encodeURIComponent(fillCopy(pick("replyText", copy.replyText), vars))}` }
      : null;

  const scenes = wish.scenes || {};
  const theme = THEMES[wish.theme] ? wish.theme : DEFAULT_THEME;

  return {
    name,
    nickname,
    displayName,
    relationship,
    theme,
    age,
    flowerCount,
    sender,
    gateLine: fillCopy(trimmed(wish.gateLine) || copy.gateLine, vars),
    photos,
    reasons,
    letter,
    finalMessage: trimmed(wish.finalMessage) || copy.finalMessage,
    music: { kind: wish.music?.kind || "builtin", url: wish.music?.url || "" },
    reply,
    scenes: {
      photos: scenes.photos !== false && photos.length > 0,
      lanterns: scenes.lanterns !== false && reasons.length > 0,
      letter: scenes.letter !== false && letter.length > 0,
      candle: scenes.candle !== false,
    },
    copy: {
      ...SHARED_COPY,
      happyBirthday: fillCopy(pick("happyBirthday", copy.happyBirthday), vars),
      candlePrompt: fillCopy(pick("candlePrompt", copy.candlePrompt), vars),
      flowersLine: fillCopy(pick("flowersLine", age ? copy.flowersWithAge : copy.flowersNoAge), vars),
      letterGreeting: fillCopy(pick("letterGreeting", copy.letterGreeting), vars),
      senderFrom: sender ? fillCopy(SHARED_COPY.senderFrom, vars) : "",
      senderSign: sender ? fillCopy(SHARED_COPY.senderSign, vars) : "",
    },
  };
}
