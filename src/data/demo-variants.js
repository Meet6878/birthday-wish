// Test variants of the demo, served at /w/demo/[variant]. Made-up data only.
// They let every test case (including the locked page) run without a database.

import { DEMO_WISH, DEMO_LIBRARY, DEMO_PHOTOS } from "@/data/demo-wish";
import { HINDI, LONG_LETTER, LONG_REASONS, SHORT_LETTER } from "@/data/demo-texts";

const ALL_ON = { photos: true, lanterns: true, letter: true, candle: true };

// All 15 distinct demo photos: tall, wide, square and one panorama.
const FIFTEEN = Object.values(DEMO_LIBRARY);

const VARIANTS = {
  hindi: {
    name: "अनन्या",
    nickname: "",
    gateLine: HINDI.gateLine,
    photos: DEMO_PHOTOS.map((p, i) => ({ ...p, caption: HINDI.captions[i] })),
    reasons: HINDI.reasons,
    letter: HINDI.letter,
    finalMessage: HINDI.finalMessage,
  },
  "long-name": { name: "Alexandrina Victoria Seraphina Montclair", nickname: "" },
  "one-photo": { photos: [DEMO_LIBRARY.goldenField] },
  "two-photos": { photos: [DEMO_LIBRARY.openBook, DEMO_LIBRARY.warmHands] },
  "fifteen-photos": { photos: FIFTEEN },
  "no-captions": { photos: DEMO_PHOTOS.map((p) => ({ ...p, caption: "", date: "" })) },
  "long-reasons": { reasons: LONG_REASONS },
  "short-letter": { letter: SHORT_LETTER },
  "long-letter": { letter: LONG_LETTER },
  "sender-start": { revealSender: "start" },
  "sender-never": { revealSender: "never" },
  empty: { reasons: [], letter: "", ageMode: "hidden" },
  "no-reasons": { reasons: [] },
  "no-letter": { letter: "" },
  "candle-off": { scenes: { ...ALL_ON, candle: false } },
  "all-off": { scenes: { photos: false, lanterns: false, letter: false, candle: false } },
  locked: { unlockAt: "2099-12-31T18:30:00.000Z" },
  "age-hidden": { ageMode: "hidden" },
  "age-typed": { ageMode: "typed", ageYears: 31, birthDate: "" },
  older: { birthDate: "1995-12-23" },
  "theme-rose": { theme: "rose", relationship: "girlfriend" },
  "theme-jasmine": { theme: "jasmine", relationship: "friend" },
  "no-reply": { replyWhatsApp: "" },
};

export const DEMO_VARIANT_IDS = Object.keys(VARIANTS);

/**
 * Returns the demo wish (variant "default") or a variant, or null if unknown.
 * `at` (ms since epoch, locked variant only) moves the unlock time so tests can
 * watch the countdown end and the page refresh itself.
 */
export function getDemoWish(variant = "default", { at } = {}) {
  if (variant === "default") return DEMO_WISH;
  const overrides = VARIANTS[variant];
  if (!overrides) return null;
  const wish = { ...DEMO_WISH, ...overrides, slug: `demo-${variant}` };
  const atMs = Number(at);
  if (variant === "locked" && Number.isFinite(atMs) && atMs > 0) {
    wish.unlockAt = new Date(atMs).toISOString();
  }
  return wish;
}
