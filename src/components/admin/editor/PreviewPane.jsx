"use client";
// The phone preview: /admin/preview in an iframe at 390 × 844, scaled to fit.
// It receives a PublicWish (built here with the same buildPublicWish as the
// server, silent) 400 ms after the last edit, and jump messages from the
// scene buttons. Same origin only.

import { useEffect, useRef, useState } from "react";
import { buildPublicWish } from "@/lib/public-wish";

const W = 390;
const H = 844;
const SCENES = [
  ["gate", "Gate", 0, () => true],
  ["name", "Name", 0.35, () => true],
  ["photos", "Photos", 0.12, (w) => w.scenes.photos],
  ["lanterns", "Lanterns", 0.08, (w) => w.scenes.lanterns],
  ["letter", "Letter", 0.3, (w) => w.scenes.letter],
  ["candle", "Candle", 0.15, (w) => w.scenes.candle],
  ["garden", "Garden", 0.7, () => true],
];

export default function PreviewPane({ content, active }) {
  const frame = useRef(null);
  const box = useRef(null);
  const buttons = useRef(null);
  const ready = useRef(false);
  const latest = useRef(null);
  const [scale, setScale] = useState(0.9);
  const [wish, setWish] = useState(null);

  const post = (message) => frame.current?.contentWindow?.postMessage(message, window.location.origin);

  // Build the preview wish after a pause in typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = buildPublicWish({ ...content, music: { kind: "none" } }, Date.now());
      latest.current = next;
      setWish(next);
      if (ready.current) post({ type: "bw-preview:wish", wish: next });
    }, 400);
    return () => clearTimeout(timer);
  }, [content]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== "bw-preview:ready") return;
      ready.current = true;
      if (latest.current) post({ type: "bw-preview:wish", wish: latest.current });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Fit the phone to the space it has.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const width = el.clientWidth;
      // Above the phone: the sticky header, section nav (and tabs on phones), then the scene buttons.
      const above = (window.innerWidth >= 1024 ? 128 : 180) + (buttons.current?.offsetHeight ?? 100) + 12;
      const room = window.innerHeight - above - 24;
      setScale(Math.max(0.4, Math.min(1, (width - 16) / W, (room - 16) / H)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [active]);

  return (
    <div className="grid gap-3" ref={box}>
      <div ref={buttons} className="flex flex-wrap gap-1" role="group" aria-label="Jump the preview to a scene">
        {SCENES.map(([id, label, local, present]) => (
          <button
            key={id}
            type="button"
            className="btn btn-small"
            disabled={!wish || !present(wish)}
            onClick={() => post({ type: "bw-preview:jump", scene: id, local })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="phone-frame mx-auto" style={{ width: W * scale + 16, height: H * scale + 16 }}>
        <iframe ref={frame} src="/admin/preview" title="Phone preview of the wish" style={{ transform: `scale(${scale})` }} />
      </div>
      <p className="field-hint text-center">Tap the clock in the preview to start, or jump to a scene. The preview is silent.</p>
    </div>
  );
}
