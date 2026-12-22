"use client";
// The background star field: drawn once (and again only when the sky changes
// size), never animated per frame. The sky fades it out with the dawn.

import { memo, useEffect, useRef } from "react";
import { mulberry32 } from "@/lib/particles";

function draw(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rng = mulberry32(2312);
  const count = Math.round(Math.min(520, Math.max(140, (w * h) / 2400)));
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = h * rng() ** 1.4; // denser high up, thinning toward the horizon
    const kind = rng();
    const r = kind < 0.72 ? 0.45 + rng() * 0.45 : kind < 0.96 ? 0.9 + rng() * 0.5 : 1.4 + rng() * 0.6;
    const alpha = (kind < 0.72 ? 0.25 + rng() * 0.35 : 0.5 + rng() * 0.4) * (1 - (y / h) * 0.55);
    const tone = rng() < 0.15 ? "220,230,255" : "255,246,224";
    if (r > 1.3) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      glow.addColorStop(0, `rgba(${tone},${alpha * 0.35})`);
      glow.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    }
    ctx.fillStyle = `rgba(${tone},${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function StarField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let size = "";
    const observer = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
      if (next === size) return;
      size = next;
      draw(canvas);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={ref} className="sky-stars" data-sky="stars" style={{ opacity: 1 }} />;
}

export default memo(StarField);
