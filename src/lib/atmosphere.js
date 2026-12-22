// Things in the sky and the sound that follow story time but are not colour:
// the background star field, the sun and the music level. Pure, so unit-tested.

import { MINUTE } from "@/lib/story";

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
