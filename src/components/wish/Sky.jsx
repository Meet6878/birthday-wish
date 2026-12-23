"use client";
// The one sky behind the whole story. Six solid layers (one per colour stop)
// blend by opacity for the top colour; the same stack under a bottom mask gives
// the horizon; a faint glow lightens the night horizon. On top: the background
// star field (drawn once, faded by opacity), the lanterns that stay in the sky
// after the lantern scene, and the sun (moved by transform).
// Opacity and transform only, so the compositor does the work. The server HTML
// is already the 11:59 night.

import { forwardRef, memo } from "react";
import { SKY_LAYERS, skyLayers } from "@/lib/story";
import { lanternGlowAt, starsAt, sunAt, sunRimAt, sunWarmthAt } from "@/lib/atmosphere";
import { hexToRgb, rgbToHex } from "@/lib/color";
import StarField from "@/components/wish/StarField";

function Layers({ name }) {
  return (
    <div className="sky-stack" data-sky={name}>
      {SKY_LAYERS.map((hex, i) => (
        <div key={hex} className="sky-layer" style={{ backgroundColor: hex, opacity: i === 0 ? 1 : 0 }} />
      ))}
    </div>
  );
}

// Each light flickers at its own pace (CSS), so the sky never pulses in step.
function LanternLights({ lights }) {
  return lights.map((light, i) => (
    <div
      key={i}
      className="sky-lantern"
      data-sky="lantern"
      style={{ left: `${light.x * 100}%`, top: `${light.y * 100}svh`, opacity: 0, "--flicker": `${2.1 + (i % 4) * 0.37}s` }}
    >
      <div className="sky-lantern-halo" />
      <div className="sky-lantern-core" />
    </div>
  ));
}

const Sky = forwardRef(function Sky({ lights = [] }, ref) {
  return (
    <div ref={ref} className="sky" aria-hidden="true">
      <Layers name="top" />
      <div className="sky-glow" data-sky="glow" style={{ opacity: 1 }} />
      <div className="sky-horizon" data-sky="horizon-band" style={{ opacity: 0 }}>
        <Layers name="horizon" />
      </div>
      <StarField />
      <LanternLights lights={lights} />
      <div className="sky-sun" data-sky="sun" style={{ opacity: 0 }}>
        <div className="sky-sun-halo" />
        <div className="sky-sun-disc" />
        <div className="sky-sun-warm" data-sky="sun-warm" />
      </div>
    </div>
  );
});

export default memo(Sky);

// The sun's centre at 6:40, as a share of the sky's height. On a wide screen the
// garden's words sit on the left and the sun can climb high on the right. On a
// portrait screen the words fill the top, so the sun stays low, in the open
// band above the hills (still true to 6:40: it has only just come up).
const SUN_HIGH = 0.26;
const SUN_HIGH_PORTRAIT = 0.54;

/**
 * Returns paint(minute, horizon), which writes only the values that changed.
 * `horizon` is where the garden's back hill is on screen (px from the top, or
 * past the bottom while the garden has not arrived): the sun rises from behind
 * it, so it never sits on the bare bottom edge of the screen. Without it, the
 * bottom edge is the horizon.
 */
export function createSkyPainter(skyEl, lights = []) {
  const top = [...skyEl.querySelectorAll('[data-sky="top"] > .sky-layer')];
  const horizon = [...skyEl.querySelectorAll('[data-sky="horizon"] > .sky-layer')];
  const glow = skyEl.querySelector('[data-sky="glow"]');
  const band = skyEl.querySelector('[data-sky="horizon-band"]');
  const stars = skyEl.querySelector('[data-sky="stars"]');
  const sun = skyEl.querySelector('[data-sky="sun"]');
  const warm = skyEl.querySelector('[data-sky="sun-warm"]');
  const lanterns = [...skyEl.querySelectorAll('[data-sky="lantern"]')];
  const last = new Map();
  const set = (node, value) => {
    const v = Math.round(value * 1000) / 1000;
    if (last.get(node) === v) return;
    node.style.opacity = String(v);
    last.set(node, v);
  };
  let lastSun = "";
  return (minute, horizonAt) => {
    const up = minute > 350;
    // Read sizes before any write, so painting never forces a layout.
    const h = up ? skyEl.clientHeight : 0;
    const w = up ? skyEl.clientWidth : 0;
    const r = up ? sun.offsetHeight / 2 : 0;
    const s = skyLayers(minute);
    s.top.forEach((o, i) => set(top[i], o));
    set(glow, s.glow);
    set(band, s.horizonOn ? 1 : 0);
    if (s.horizonOn) s.horizon.forEach((o, i) => set(horizon[i], o));
    set(stars, starsAt(minute));
    lanterns.forEach((el, i) => {
      const glow = lanternGlowAt(lights[i], minute);
      set(el, glow.opacity);
      // Only a lit light flickers (lanterns.css): an unseen loop still costs frames.
      const lit = glow.opacity > 0;
      if (last.get(`lit${i}`) !== lit) {
        el.toggleAttribute("data-lit", lit);
        last.set(`lit${i}`, lit);
      }
      const lift = `translate3d(-50%, calc(-50% - ${(glow.lift * 100).toFixed(2)}svh), 0)`;
      if (last.get(`lift${i}`) !== lift) {
        el.style.transform = lift;
        last.set(`lift${i}`, lift);
      }
    });
    set(sun, up ? Math.min(1, (minute - 350) / 10) : 0);
    if (!up) return;
    // Out of sight (centre one radius below the hill), then its rim over the
    // hill (a quarter of the disc showing) at 6:10, then the climb. During the
    // hand-off into the garden (time holds at 6:10) it comes up with the hills.
    const high = h > w * 1.15 ? SUN_HIGH_PORTRAIT : SUN_HIGH;
    const hill = Number.isFinite(horizonAt) ? horizonAt : h;
    const hidden = hill + r;
    const rim = hill + r * 0.45;
    // Until the hills come up it waits just under the bottom edge: no disc
    // shows, but its halo warms the bottom of the dawn sky.
    const y = Math.min(h + r * 1.08, hidden - (hidden - rim) * sunRimAt(minute) - (rim - h * high) * sunAt(minute));
    const transform = `translate3d(-50%, ${(y - r).toFixed(1)}px, 0)`;
    if (transform !== lastSun) sun.style.transform = lastSun = transform;
    set(warm, sunWarmthAt(minute));
  };
}

/** Composites the painted top layers back into one colour (used by tests). */
export function readSkyTop(skyEl) {
  const layers = [...skyEl.querySelectorAll('[data-sky="top"] > .sky-layer')];
  let rgb = [0, 0, 0];
  layers.forEach((layer, i) => {
    const alpha = Number(layer.style.opacity || 0);
    const colour = hexToRgb(SKY_LAYERS[i]);
    rgb = rgb.map((v, k) => v + (colour[k] - v) * alpha);
  });
  return rgbToHex(rgb);
}
