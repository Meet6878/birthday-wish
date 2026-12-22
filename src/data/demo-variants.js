// Test variants of the demo, served at /w/demo/[variant]. Made-up data only.
// They let every test case (including the locked page) run without a database.

import { DEMO_WISH, DEMO_PHOTOS } from "@/data/demo-wish";

const ALL_ON = { photos: true, lanterns: true, letter: true, candle: true };

// 15 prints mixing tall, wide, square and panorama shapes.
const FIFTEEN = Array.from({ length: 15 }, (_, i) => {
  const base = DEMO_PHOTOS[i % DEMO_PHOTOS.length];
  return { ...base, publicId: `${base.publicId}-${i + 1}`, caption: `${base.caption} (${i + 1})` };
});

const VARIANTS = {
  hindi: { name: "अनन्या", nickname: "" },
  "long-name": { name: "Alexandrina Victoria Seraphina Montclair", nickname: "" },
  "one-photo": { photos: [DEMO_PHOTOS[1]] },
  "fifteen-photos": { photos: FIFTEEN },
  empty: { reasons: [], letter: "", showAge: false },
  "no-reasons": { reasons: [] },
  "no-letter": { letter: "" },
  "candle-off": { scenes: { ...ALL_ON, candle: false } },
  "all-off": { scenes: { photos: false, lanterns: false, letter: false, candle: false } },
  locked: { unlockAt: "2099-12-31T18:30:00.000Z" },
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
