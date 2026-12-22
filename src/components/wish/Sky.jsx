"use client";
// The one sky behind the whole story. Six solid layers (one per colour stop)
// blend by opacity for the top colour; the same stack under a bottom mask gives
// the horizon; a faint glow lightens the night horizon. Opacity only, so the
// compositor does the work. The server HTML is already the 11:59 night.

import { forwardRef, memo } from "react";
import { SKY_LAYERS, skyLayers } from "@/lib/story";
import { hexToRgb, rgbToHex } from "@/lib/color";

function Layers({ name }) {
  return (
    <div className="sky-stack" data-sky={name}>
      {SKY_LAYERS.map((hex, i) => (
        <div key={hex} className="sky-layer" style={{ backgroundColor: hex, opacity: i === 0 ? 1 : 0 }} />
      ))}
    </div>
  );
}

const Sky = forwardRef(function Sky(_props, ref) {
  return (
    <div ref={ref} className="sky" aria-hidden="true">
      <Layers name="top" />
      <div className="sky-glow" data-sky="glow" style={{ opacity: 1 }} />
      <div className="sky-horizon" data-sky="horizon-band" style={{ opacity: 0 }}>
        <Layers name="horizon" />
      </div>
    </div>
  );
});

export default memo(Sky);

/** Returns paint(minute), which writes only the opacities that changed. */
export function createSkyPainter(skyEl) {
  const top = [...skyEl.querySelectorAll('[data-sky="top"] > .sky-layer')];
  const horizon = [...skyEl.querySelectorAll('[data-sky="horizon"] > .sky-layer')];
  const glow = skyEl.querySelector('[data-sky="glow"]');
  const band = skyEl.querySelector('[data-sky="horizon-band"]');
  const last = new Map();
  const set = (node, value) => {
    const v = Math.round(value * 1000) / 1000;
    if (last.get(node) === v) return;
    node.style.opacity = String(v);
    last.set(node, v);
  };
  return (minute) => {
    const s = skyLayers(minute);
    s.top.forEach((o, i) => set(top[i], o));
    set(glow, s.glow);
    set(band, s.horizonOn ? 1 : 0);
    if (s.horizonOn) s.horizon.forEach((o, i) => set(horizon[i], o));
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
