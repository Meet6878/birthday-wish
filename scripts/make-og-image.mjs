// Makes the link-preview card, src/app/opengraph-image.jpg (1200 x 630): the
// story's 11:59 night, the gate's clock and "Something is waiting for you".
// Never anything from a wish. It borrows the site's own fonts, so run it
// against a running build:
//   npm run build && npm start      (in another terminal)
//   node scripts/make-og-image.mjs [http://localhost:3000]
// The square middle (630 x 630) holds everything, for apps that crop the
// preview to a square thumbnail.

import { chromium } from "@playwright/test";
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/app/opengraph-image.jpg");
const base = process.argv[2] || "http://localhost:3000";

const CARD = `
<style>
  html, body { margin: 0; background: #0c1226; }
  .card { position: relative; width: 1200px; height: 630px; overflow: hidden;
    background: linear-gradient(#0c1226 0%, #111a35 55%, #1b2b4b 100%); color: #f4ede0; }
  .card canvas { position: absolute; inset: 0; }
  .glow { position: absolute; inset: auto 0 0; height: 46%;
    background: radial-gradient(60% 70% at 50% 100%, rgb(246 169 59 / 0.10), rgb(246 169 59 / 0) 70%),
                radial-gradient(110% 90% at 50% 100%, rgb(44 65 99 / 0.75), rgb(44 65 99 / 0) 75%); }
  .middle { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 34px; }
  .clock { display: flex; align-items: center; gap: 12px; }
  .tile { width: 96px; height: 92px; border-radius: 12px; display: grid; place-items: center;
    background: linear-gradient(#253458 0 50%, #1c2947 50% 100%); box-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
    font-size: 64px; line-height: 1; padding-top: 8px; box-sizing: border-box; }
  .colon { font-size: 54px; opacity: 0.8; }
  h1 { margin: 0; font-size: 66px; line-height: 1.12; font-weight: 400; text-align: center; letter-spacing: 0.01em; }
</style>
<div class="card" id="card">
  <canvas id="stars" width="2400" height="1260" style="width:1200px;height:630px"></canvas>
  <div class="glow"></div>
  <div class="middle">
    <div class="clock font-display" aria-hidden="true"><span class="tile">11</span><span class="colon">:</span><span class="tile">59</span></div>
    <h1 class="font-display">Something is<br>waiting for you</h1>
  </div>
</div>`;

// The same seeded field as the story's StarField, drawn once at 2x.
function drawStars() {
  const canvas = document.getElementById("stars");
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  let seed = 2312;
  const rng = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const w = 1200;
  const h = 630;
  for (let i = 0; i < 320; i++) {
    const x = rng() * w;
    const y = h * rng() ** 1.4;
    const kind = rng();
    const r = kind < 0.72 ? 0.5 + rng() * 0.45 : kind < 0.96 ? 0.95 + rng() * 0.5 : 1.5 + rng() * 0.7;
    const alpha = (kind < 0.72 ? 0.3 + rng() * 0.35 : 0.55 + rng() * 0.4) * (1 - (y / h) * 0.55);
    const tone = rng() < 0.15 ? "220,230,255" : "255,246,224";
    if (r > 1.3) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
      glow.addColorStop(0, `rgba(${tone},${alpha * 0.4})`);
      glow.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    }
    ctx.fillStyle = `rgba(${tone},${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(base); // for the site's own fonts and CSS variables
await page.evaluate((html) => {
  document.body.innerHTML = html;
}, CARD);
await page.evaluate(drawStars);
await page.evaluate(() => document.fonts.ready);
await page.locator("#card").screenshot({ path: OUT, type: "jpeg", quality: 84 });
await browser.close();
console.log(`${path.relative(ROOT, OUT)}: ${Math.round(statSync(OUT).size / 1024)} KB`);
