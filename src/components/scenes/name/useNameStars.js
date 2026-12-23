"use client";
// Builds her name in stars on the shared canvas: draws the name offscreen in
// Rozha One, samples star targets (lib/particles.js), and registers a layer that
// moves every star with the scene's scrubbed progress. Stars move away from her
// finger during the hold. Motion only: in reduced motion nothing here runs and
// the plain name shows. Publishes its readability for tests (probe "name").

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useStory } from "@/components/wish/StoryContext";
import {
  MAX_RADIUS,
  densityScale,
  fitName,
  ghostAlpha,
  graphemes,
  mulberry32,
  planStars,
  readability,
  sampleTargets,
  starAt,
  starCap,
  starRadius,
  starsPerGlyph,
  topUpGlyphs,
  trimToCap,
  wrapName,
} from "@/lib/particles";

const LINE_HEIGHT = 1.12;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// A resting cursor stops pushing after this long, so the cursor she clicked
// "tap anywhere" with does not leave a hole in her name. A finger pushes for as
// long as it touches.
const CURSOR_REST_MS = 700;

/** The name drawn white on a canvas the size of its box, plus its alpha mask. */
function drawName(lines, size, family, width) {
  const pad = Math.ceil(size * 0.3);
  const height = Math.ceil(lines.length * size * LINE_HEIGHT + pad * 2);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.font = `${size}px ${family}`;
  ctx.fillStyle = "#fff6e0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, pad + (i + 0.5) * size * LINE_HEIGHT));
  const rgba = ctx.getImageData(0, 0, canvas.width, height).data;
  const data = new Uint8Array(canvas.width * height);
  let top = height;
  let bottom = 0;
  for (let i = 0; i < data.length; i++) {
    data[i] = rgba[i * 4 + 3];
    if (data[i] >= 128) {
      const y = Math.floor(i / canvas.width);
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  const boxes = [];
  lines.forEach((line, i) => {
    const lineWidth = ctx.measureText(line).width;
    let x = (canvas.width - lineWidth) / 2;
    const y0 = pad + i * size * LINE_HEIGHT;
    let prefix = "";
    for (const g of graphemes(line)) {
      const x0 = x;
      prefix += g;
      x = (canvas.width - lineWidth) / 2 + ctx.measureText(prefix).width;
      if (g.trim()) boxes.push({ x0, x1: x, y0, y1: y0 + size * LINE_HEIGHT });
    }
  });
  return { canvas, mask: { data, width: canvas.width, height }, top, bottom, boxes };
}

export function useNameStars(scopeRef, name, progressRef) {
  const { particles, registerProbe } = useStory();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = scopeRef.current.closest("[data-scene]");
        const stage = section.querySelector(".scene-stage");
        const title = scopeRef.current.querySelector("[data-name]");
        const family = getComputedStyle(title).fontFamily;
        const state = { stars: [], visible: false, size: "", probe: null, ghost: null };
        const pointer = { x: 0, y: 0, on: false, touch: false, moved: 0 };
        const pushStrength = (now) =>
          !pointer.on ? 0 : pointer.touch ? 1 : clamp01(1 - (now - pointer.moved - CURSOR_REST_MS) / 500);
        let offsets = new Float32Array(0);
        let cancelled = false;

        const build = () => {
          const w = stage.clientWidth;
          const h = stage.clientHeight;
          state.size = `${w}x${h}`;
          // A hidden frame (the admin's preview tab) has no size yet: build on the
          // refresh after it is shown, since onRefresh sees the size change.
          if (!w || !h) {
            state.stars = [];
            return;
          }
          const phone = w < 768;
          const maxRadius = phone ? MAX_RADIUS.phone : MAX_RADIUS.desktop;
          const boxWidth = Math.round(w * (phone ? 0.86 : 0.7));
          const measureCtx = document.createElement("canvas").getContext("2d");
          measureCtx.font = `100px ${family}`;
          const measure = (text) => measureCtx.measureText(text).width;
          const lines = wrapName(name, measure);
          const long = graphemes(name).filter((g) => g.trim()).length > 12;
          const cap = starCap(name, phone);
          let size = fitName(lines, measure, {
            maxWidth: boxWidth,
            maxHeight: h * (phone ? 0.3 : 0.36),
            maxSize: phone ? 150 : 210,
            lineHeight: LINE_HEIGHT,
          });
          let drawn = drawName(lines, size, family, boxWidth);
          const ink = drawn.mask.data.reduce((n, a) => n + (a >= 128 ? 1 : 0), 0);
          const shrink = densityScale(ink, cap, maxRadius);
          if (shrink < 0.98) {
            size = Math.max(8, Math.floor(size * shrink));
            drawn = drawName(lines, size, family, boxWidth);
          }
          const rng = mulberry32(name.length * 7919 + w);
          const { points, step } = sampleTargets(drawn.mask, cap, rng);
          const targets = trimToCap(topUpGlyphs(points, drawn.boxes, drawn.mask, rng), drawn.boxes, cap, rng);
          const radius = starRadius(step, long, maxRadius);

          // Size the (invisible) heading to the drawn name, then place the stars on it.
          const inkHeight = Math.max(1, drawn.bottom - drawn.top + 1);
          title.style.width = `${boxWidth}px`;
          title.style.height = `${inkHeight}px`;
          title.dataset.stars = "ready";
          const s = stage.getBoundingClientRect();
          const t = title.getBoundingClientRect();
          const left = t.left - s.left;
          const top = t.top - s.top - drawn.top;
          const placed = targets.map((p) => ({ x: p.x + left, y: p.y + top }));
          state.stars = planStars(placed, { width: w, height: h }, { x: left + boxWidth / 2, y: t.top - s.top + inkHeight / 2 }, boxWidth * 0.9, rng);
          state.radius = radius;
          state.repel = phone ? 70 : 110;
          state.ghost = { canvas: drawn.canvas, x: left, y: top };
          offsets = new Float32Array(state.stars.length * 4);
          const perGlyph = starsPerGlyph(targets, drawn.boxes);
          // Readability with every star at its own drawn size.
          const drawnStars = targets.map((p, i) => ({ ...p, r: radius * state.stars[i].size }));
          state.probe = {
            stars: targets.length,
            cap,
            iou: readability(drawnStars, radius, drawn.mask),
            minPerGlyph: perGlyph.length ? Math.min(...perGlyph) : 0,
            glyphs: drawn.boxes.length,
            lines: lines.length,
            fontSize: size,
            radius,
          };
          particles.wake();
        };

        const draw = (engine, dt) => {
          const p = progressRef.current.p;
          const s = stage.getBoundingClientRect();
          // Fades in as the stage slides up, and out over the first half of the
          // hand-off as it leaves, so the settled stars never slide up as a block.
          const arrive = (1 - clamp01(s.top / s.height)) * (1 - clamp01(-s.top / (s.height * 0.5)));
          if (arrive <= 0 || s.bottom <= 0) return;
          const { ctx } = engine;
          const ghost = ghostAlpha(name, p) * arrive;
          if (ghost > 0.003) {
            ctx.globalAlpha = ghost;
            ctx.drawImage(state.ghost.canvas, s.left + state.ghost.x, s.top + state.ghost.y);
          }
          const now = performance.now();
          const time = now / 1000;
          const strength = p > 0.28 && p < 0.8 ? pushStrength(now) : 0;
          const repelOn = strength > 0;
          const R = state.repel;
          const damp = Math.exp(-7 * dt);
          let push = 0;
          state.stars.forEach((star, i) => {
            const at = starAt(star, p, time);
            const k = i * 4;
            let ox = offsets[k];
            let oy = offsets[k + 1];
            let vx = offsets[k + 2];
            let vy = offsets[k + 3];
            const x = s.left + at.x;
            const y = s.top + at.y;
            if (repelOn) {
              const dx = x + ox - pointer.x;
              const dy = y + oy - pointer.y;
              const d = Math.hypot(dx, dy);
              if (d < R && d > 0.01) {
                const push = (1 - d / R) ** 2 * 2600 * strength * dt;
                vx += (dx / d) * push;
                vy += (dy / d) * push;
              }
            }
            vx = (vx - ox * 34 * dt) * damp;
            vy = (vy - oy * 34 * dt) * damp;
            ox += vx * dt;
            oy += vy * dt;
            offsets[k] = ox;
            offsets[k + 1] = oy;
            offsets[k + 2] = vx;
            offsets[k + 3] = vy;
            push = Math.max(push, Math.abs(ox) + Math.abs(oy));
            const r = state.radius * at.scale;
            engine.star(x + ox, y + oy, r, at.alpha * arrive, star.warm ? "warm" : "cool");
            if (star.glint) engine.glint(x + ox, y + oy, r, at.alpha * arrive * 0.8);
          });
          state.push = push;
        };

        const onMouse = (e) => {
          if (e.pointerType === "touch") return;
          pointer.x = e.clientX;
          pointer.y = e.clientY;
          pointer.on = true;
          pointer.touch = false;
          pointer.moved = performance.now();
        };
        const onTouch = (e) => {
          const touch = e.touches[0];
          pointer.on = Boolean(touch);
          pointer.touch = true;
          if (touch) {
            pointer.x = touch.clientX;
            pointer.y = touch.clientY;
          }
        };
        const offPointer = () => (pointer.on = false);
        const listen = { passive: true };
        window.addEventListener("pointermove", onMouse, listen);
        document.documentElement.addEventListener("pointerleave", offPointer, listen);
        window.addEventListener("touchstart", onTouch, listen);
        window.addEventListener("touchmove", onTouch, listen);
        window.addEventListener("touchend", onTouch, listen);
        window.addEventListener("touchcancel", offPointer, listen);

        const onRefresh = () => {
          if (`${stage.clientWidth}x${stage.clientHeight}` !== state.size) build();
        };
        const fontLoad = document.fonts ? document.fonts.load(`100px ${family}`, name) : Promise.resolve();
        fontLoad
          .catch(() => {})
          .then(() => {
            if (!cancelled) build();
          });
        ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            state.visible = self.isActive;
            if (self.isActive) particles.wake();
          },
        });
        ScrollTrigger.addEventListener("refresh", onRefresh);
        const removeLayer = particles.add({ active: () => state.visible && state.stars.length > 0, draw });
        const removeProbe = registerProbe("name", () => state.probe && { ...state.probe, push: state.push ?? 0 });

        return () => {
          cancelled = true;
          removeLayer();
          removeProbe();
          ScrollTrigger.removeEventListener("refresh", onRefresh);
          window.removeEventListener("pointermove", onMouse, listen);
          document.documentElement.removeEventListener("pointerleave", offPointer, listen);
          window.removeEventListener("touchstart", onTouch, listen);
          window.removeEventListener("touchmove", onTouch, listen);
          window.removeEventListener("touchend", onTouch, listen);
          window.removeEventListener("touchcancel", offPointer, listen);
          title.style.width = "";
          title.style.height = "";
          delete title.dataset.stars;
        };
      });
      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: [name] },
  );
}
