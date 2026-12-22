"use client";
// The candle's automatic sunrise: a quick scroll to the flame-out point (the
// scrubbed timeline snuffs the flame), one second of darkness, then a slow
// six-second scroll into the garden. Scroll stays the only thing that moves
// time; this just scrolls for her. Any wheel, touch, pointer or key from her
// stops it at once and leaves her exactly where she is.

const CANCEL_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"];
const DARK_HOLD_MS = 1000; // the `dark-hold` duration
const SUNRISE_SECONDS = 6; // the `auto-sunrise` duration

const easeQuick = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeSunrise = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/** Starts the sequence and returns cancel(). onEnd(reason) runs once: "done" or "cancelled". */
export function runAutoSunrise({ lenis, flameOutY, gardenY, onPhase, onEnd }) {
  let over = false;
  let holdTimer = null;
  const listen = { capture: true, passive: true };

  const finish = (reason) => {
    if (over) return;
    over = true;
    clearTimeout(armTimer);
    clearTimeout(holdTimer);
    CANCEL_EVENTS.forEach((type) => window.removeEventListener(type, cancel, listen));
    onEnd?.(reason);
  };
  const cancel = () => {
    if (over) return;
    lenis.reset(); // stop the animation where it is
    finish("cancelled");
  };

  // Listen only after the tap that started this has finished dispatching.
  const armTimer = setTimeout(() => {
    if (!over) CANCEL_EVENTS.forEach((type) => window.addEventListener(type, cancel, listen));
  }, 0);

  const sunrise = () => {
    if (over) return;
    onPhase?.("sunrise");
    lenis.scrollTo(gardenY, {
      duration: SUNRISE_SECONDS,
      easing: easeSunrise,
      force: true,
      onComplete: () => finish("done"),
    });
  };
  const hold = () => {
    if (over) return;
    onPhase?.("dark");
    holdTimer = setTimeout(sunrise, DARK_HOLD_MS);
  };

  onPhase?.("snuff");
  const distance = Math.abs(flameOutY - window.scrollY);
  if (window.scrollY >= flameOutY - 1) hold();
  else {
    lenis.scrollTo(flameOutY, {
      duration: Math.min(1.6, 0.6 + distance / 2500),
      easing: easeQuick,
      force: true,
      onComplete: hold,
    });
  }
  return cancel;
}
