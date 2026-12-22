"use client";
// One shared canvas and one loop on GSAP's ticker for every particle effect
// (gate sparks, her name in stars). The loop runs only while something is
// visible and the tab is shown, and stops itself when nothing is left to draw.
// Never draws the background star field (that is drawn once, in the sky).

import { gsap } from "@/lib/gsap";

const MAX_DPR = 2;
const COLOURS = { cool: [255, 246, 224], warm: [255, 228, 186], spark: [246, 169, 59] };

// A star sprite: a white-hot core (half bright exactly at the star's radius,
// which is what the readability test rasterises) and a faint halo to 2.5 radii.
const SPRITE_REACH = 2.5;

function makeSprite([r, g, b]) {
  const size = 40;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(20, 20, 0, 20, 20, 20);
  grad.addColorStop(0, "rgba(255,255,250,1)");
  grad.addColorStop(0.22, `rgba(${r},${g},${b},0.96)`);
  grad.addColorStop(0.4, `rgba(${r},${g},${b},0.5)`);
  grad.addColorStop(0.58, `rgba(${r},${g},${b},0.12)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

// A four-point glint for the few brightest stars.
function makeGlint() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  for (const [w, h] of [
    [size, 2],
    [2, size],
  ]) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,250,235,0.9)");
    grad.addColorStop(1, "rgba(255,250,235,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(32 - w / 2, 32 - h / 2, w, h);
  }
  return canvas;
}

export function createParticleEngine() {
  let canvas = null;
  let ctx = null;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let running = false;
  let frames = 0;
  let sprites = null;
  let sparks = [];
  const layers = new Set();

  function resize() {
    if (!canvas) return;
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const anyActive = () => sparks.length > 0 || [...layers].some((layer) => layer.active());

  function drawSparks(dt) {
    const next = [];
    for (const s of sparks) {
      s.age += dt;
      if (s.age >= s.life) continue;
      s.vx *= Math.exp(-1.8 * dt);
      s.vy = s.vy * Math.exp(-1.8 * dt) + 240 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const k = 1 - s.age / s.life;
      ctx.globalAlpha = k * 0.7;
      ctx.strokeStyle = "rgb(246,169,59)";
      ctx.lineWidth = s.r * 0.8;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      api.star(s.x, s.y, s.r * (0.6 + 0.4 * k), k, s.warm ? "warm" : "cool");
      next.push(s);
    }
    sparks = next;
  }

  function tick(_time, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    let alive = false;
    for (const layer of layers) {
      if (!layer.active()) continue;
      layer.draw(api, dt);
      alive = true;
    }
    if (sparks.length) {
      drawSparks(dt);
      alive = true;
    }
    frames += 1;
    if (!alive) stop();
  }

  function start() {
    if (running || !ctx || document.hidden) return;
    running = true;
    gsap.ticker.add(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  const wake = () => {
    if (anyActive()) start();
  };
  const onVisibility = () => (document.hidden ? stop() : wake());

  const api = {
    attach(el) {
      canvas = el;
      ctx = el.getContext("2d");
      sprites = {
        cool: makeSprite(COLOURS.cool),
        warm: makeSprite(COLOURS.warm),
        spark: makeSprite(COLOURS.spark),
        glint: makeGlint(),
      };
      resize();
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", onVisibility);
      wake();
    },
    detach() {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas = ctx = null;
    },
    /** layer = { active(): boolean, draw(engine, dt) }. Returns remove(). */
    add(layer) {
      layers.add(layer);
      wake();
      return () => layers.delete(layer);
    },
    wake,
    get ctx() {
      return ctx;
    },
    get size() {
      return { width, height };
    },
    /** One soft star: radius is the visible core, the halo is drawn around it. */
    star(x, y, radius, alpha, tone = "cool") {
      if (alpha <= 0.004) return;
      const size = radius * SPRITE_REACH * 2;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.drawImage(sprites[tone], x - size / 2, y - size / 2, size, size);
    },
    /** A thin four-point flare over a bright star. */
    glint(x, y, radius, alpha) {
      if (alpha <= 0.01) return;
      const size = radius * 7;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.drawImage(sprites.glint, x - size / 2, y - size / 2, size, size);
    },
    /** About 60 sparks thrown from where her finger touched the gate. */
    sparks(x, y, count = 60) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 320;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 80,
          age: 0,
          life: 0.7 + Math.random() * 0.9,
          r: 1 + Math.random() * 1.4,
          warm: Math.random() < 0.6,
        });
      }
      wake();
    },
    state: () => ({ running, layers: layers.size, sparks: sparks.length, frames }),
  };
  return api;
}
