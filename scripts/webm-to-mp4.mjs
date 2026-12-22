// Turns a Playwright WebM recording into an MP4 that plays on a Mac and an
// iPhone: plays it in the installed Google Chrome (Playwright's own Chromium
// has no H.264 encoder) and records it with MediaRecorder as H.264, in real
// time. On macOS it is then remuxed with avconvert into a fast-start MP4.
// Usage: node scripts/webm-to-mp4.mjs screenshots/phase3/demo-phone.webm screenshots/phase3/demo-phone.mp4
import { execFileSync } from "node:child_process";
import { renameSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const [input, output] = process.argv.slice(2).map((p) => p && resolve(p));
if (!input || !output) {
  console.error("Usage: node scripts/webm-to-mp4.mjs <in.webm> <out.mp4>");
  process.exit(1);
}

const ORIGIN = "http://convert.local";
const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ acceptDownloads: true });
await page.route(`${ORIGIN}/video.webm`, (route) => route.fulfill({ path: input, contentType: "video/webm" }));
await page.route(`${ORIGIN}/`, (route) =>
  route.fulfill({ contentType: "text/html", body: '<!doctype html><video id="v" src="/video.webm" muted playsinline preload="auto"></video>' }),
);
await page.goto(`${ORIGIN}/`);
const download = page.waitForEvent("download", { timeout: 15 * 60_000 });
const seconds = await page.evaluate(async () => {
  const video = document.getElementById("v");
  await new Promise((done) => (video.readyState >= 3 ? done() : video.addEventListener("canplaythrough", done, { once: true })));
  const recorder = new MediaRecorder(video.captureStream(), { mimeType: "video/mp4;codecs=avc1.4D401F", videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  recorder.onstop = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
    link.download = "video.mp4";
    link.click();
  };
  video.addEventListener("ended", () => recorder.stop(), { once: true });
  recorder.start(1000);
  await video.play();
  return video.duration;
});
console.log(`Recording ${Math.round(seconds)} s in real time…`);
const raw = `${output}.raw.mp4`;
await (await download).saveAs(raw);
await browser.close();

if (process.platform === "darwin") {
  execFileSync("avconvert", ["--source", raw, "--preset", "PresetPassthrough", "--output", output, "--replace"], { stdio: "ignore" });
  rmSync(raw);
} else {
  renameSync(raw, output);
}
console.log(`Saved ${output}`);
