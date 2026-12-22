// Things in the sky and the sound that follow story time but are not colour:
// the background star field, the sun, the lantern lights and the music level.
// Pure, so unit-tested.

import { MINUTE, interpolateKeys } from "@/lib/story";
import { lanternPlan } from "@/lib/pacing";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => t * t * (3 - 2 * t);

/** Background star field opacity: full all night, thinning out with the dawn. */
export function starsAt(minute) {
  if (minute <= MINUTE.darkEnd) return 1;
  return 1 - smooth(clamp01((minute - MINUTE.darkEnd) / (364 - MINUTE.darkEnd)));
}

/**
 * The sun's climb: 0 = its rim on the horizon at the garden's start (6:10),
 * 1 = as high as it goes at 6:40 (see sunRimAt for the rim coming up before).
 * Returns the share of the climb; the sky turns it into pixels.
 */
export function sunAt(minute) {
  if (minute <= MINUTE.garden) return 0;
  const t = clamp01((minute - MINUTE.garden) / (MINUTE.end - MINUTE.garden));
  return 1 - (1 - t) * (1 - t); // fast first, then slowing as it climbs
}

/**
 * Before the climb, the sun's rim comes up: 0 (out of sight) at 6:00, 1 (its
 * rim on the horizon) at 6:10, where the candle scene ends and the garden's
 * hills slide in front of it.
 */
export function sunRimAt(minute) {
  const t = clamp01((minute - (MINUTE.garden - 10)) / 10);
  return Math.sin((t * Math.PI) / 2);
}

/** How warm (low, red) the sun looks: 1 at the horizon, 0 once it is up. */
export function sunWarmthAt(minute) {
  return 1 - clamp01((minute - MINUTE.garden) / 18);
}

// Where each lantern settles once it has floated away: share of the width and
// of the small viewport height. Upper sky, clear of the clock and sound button.
export const LANTERN_SPOTS = [
  [0.3, 0.17], [0.69, 0.13], [0.15, 0.27], [0.85, 0.24], [0.5, 0.11],
  [0.61, 0.29], [0.38, 0.3], [0.22, 0.12], [0.77, 0.34], [0.92, 0.15],
];

/**
 * The lanterns that stay in the sky until dawn, one per reason: where each
 * settles and the story minutes over which it takes over from the scene's own
 * lantern (the second half of its float). Empty when the scene is skipped.
 */
export function lanternLights(story, reasons) {
  const scene = story.scenes.find((s) => s.id === "lanterns");
  if (!scene) return [];
  return lanternPlan(reasons).lanterns.map((lantern, i) => {
    const [a, b] = lantern.float;
    const [x, y] = LANTERN_SPOTS[i % LANTERN_SPOTS.length];
    return { x, y, from: interpolateKeys(scene.keys, a + (b - a) * 0.5), to: interpolateKeys(scene.keys, b) };
  });
}

/**
 * A settled lantern's light: fading in as it arrives, slowly dimming and drifting
 * higher through the small hours, then gone with the stars at dawn.
 * Returns { opacity, lift } where lift is a share of the viewport height.
 */
export function lanternGlowAt(light, minute) {
  if (minute <= light.from) return { opacity: 0, lift: 0 };
  const arrive = smooth(clamp01((minute - light.from) / Math.max(0.01, light.to - light.from)));
  const age = clamp01((minute - light.to) / Math.max(1, MINUTE.candle - light.to));
  return { opacity: arrive * (1 - 0.35 * age) * starsAt(minute), lift: 0.035 * age };
}

const QUIET = 0.12; // about -18 dB: the flame is out and the night holds its breath

/**
 * Music level (0..1) keyed to story time: full all night, dipping almost to
 * silence as the flame goes out, holding through the dark second, and swelling
 * back with the sunrise. Scrolling and the candle tap give the same result.
 */
export function musicLevelAt(minute) {
  if (minute <= MINUTE.flameOut - 1.5) return 1;
  if (minute < MINUTE.flameOut) return 1 - (1 - QUIET) * smooth(clamp01((minute - (MINUTE.flameOut - 1.5)) / 1.5));
  if (minute <= MINUTE.darkEnd) return QUIET;
  return QUIET + (1 - QUIET) * smooth(clamp01((minute - MINUTE.darkEnd) / (MINUTE.rose + 8 - MINUTE.darkEnd)));
}
