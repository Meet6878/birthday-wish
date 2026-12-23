// The speed targets (docs/PROMPT.md: main content under 2.5 s, layout shift
// under 0.1, smooth at 4x CPU) with 15 real-size photos, against the throwaway
// test server (in-memory MongoDB, fake uploads). Photos the size a phone takes
// (4032 px, a few MB) go through the real editor, which shrinks them in the
// browser, then she opens the wish as a mid-range Android phone on slow 4G with
// a 4x slower CPU. Chromium only (throttling goes through DevTools). The
// numbers are printed so changes show.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { devices } from "@playwright/test";
import { createWish, demoPhotoFiles, expect, resetData, signIn, slugOf, test, waitSaved, waitUploads } from "./helpers.js";

// Lighthouse's mobile profile: slow 4G and a 4x slower CPU.
const SLOW_4G = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };
const CPU = 4;

/** Phone-sized JPEGs from the demo photos: longest side 4032 px, with sensor-like grain so they weigh what a phone photo weighs. */
async function phonePhotos(page, testInfo) {
  await page.goto("about:blank");
  const out = [];
  for (const [i, file] of demoPhotoFiles(15).entries()) {
    const source = `data:image/jpeg;base64,${readFileSync(file).toString("base64")}`;
    const base64 = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const scale = 4032 / Math.max(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = pixels.data;
      let seed = 7;
      for (let k = 0; k < d.length; k += 4) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        const grain = (seed % 13) - 6;
        d[k] += grain;
        d[k + 1] += grain;
        d[k + 2] += grain;
      }
      ctx.putImageData(pixels, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = "";
      for (let k = 0; k < bytes.length; k += 0x8000) text += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
      return btoa(text);
    }, source);
    const path = testInfo.outputPath(`phone-${String(i + 1).padStart(2, "0")}.jpg`);
    writeFileSync(path, Buffer.from(base64, "base64"));
    out.push(path);
  }
  return out;
}

test("15 real-size photos: her phone on slow 4G meets the speed targets", async ({ page, browser, browserName }, testInfo) => {
  test.skip(browserName !== "chromium", "network and CPU throttling go through Chromium's DevTools");
  test.setTimeout(400_000);
  await resetData();
  const files = await phonePhotos(page, testInfo);
  const sizes = files.map((f) => statSync(f).size);

  await signIn(page);
  await createWish(page);
  await page.fill("#name", "Ananya");
  await page.locator("input[type=file][multiple]").setInputFiles(files);
  await waitUploads(page, 15);
  await waitSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("#wish-link")).toBeVisible();
  const slug = await slugOf(page);

  // Her: a mid-range Android phone, a fresh browser, slow 4G, 4x CPU.
  const her = await browser.newContext({ ...devices["Pixel 7"], baseURL: testInfo.project.use.baseURL });
  const phone = await her.newPage();
  const cdp = await her.newCDPSession(phone);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", SLOW_4G);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await phone.addInitScript(() => {
    window.__vitals = { cls: 0, lcp: 0, fcp: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__vitals.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      window.__vitals.lcp = list.getEntries().at(-1).startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") window.__vitals.fcp = entry.startTime;
    }).observe({ type: "paint", buffered: true });
  });
  const started = Date.now();
  await phone.goto(`/w/${slug}`, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector('[data-story][data-ready="true"]', { timeout: 60_000 });
  const readyMs = Date.now() - started;
  await phone.waitForTimeout(1500);
  const tapped = Date.now();
  await phone.tap('[data-scene="gate"] button');
  await expect(phone.locator("[data-story]")).toHaveAttribute("data-gate", "open", { timeout: 3000 });
  const gateOpenMs = Date.now() - tapped;
  const vitals = await phone.evaluate(() => window.__vitals);

  // Scroll down to the photos, then through the line, counting frames.
  const yFor = (id, local) => phone.evaluate(([i, l]) => window.__midnight.yFor(i, l), [id, local]);
  await phone.evaluate((y) => window.scrollTo(0, y), await yFor("photos", 0));
  await phone.waitForTimeout(1500);
  await phone.evaluate(() => {
    const times = [];
    let last = performance.now();
    window.__frameLog = { times, on: true };
    const tick = (now) => {
      times.push(now - last);
      last = now;
      if (window.__frameLog.on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const end = await yFor("photos", 0.6);
  for (let y = await phone.evaluate(() => scrollY); y < end; y += 60) {
    await phone.evaluate((top) => window.scrollTo(0, top), y);
    await phone.waitForTimeout(50);
  }
  const frames = await phone.evaluate(() => {
    window.__frameLog.on = false;
    const sorted = window.__frameLog.times.slice(1).sort((a, b) => a - b);
    const at = (p) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]);
    return { frames: sorted.length, median: at(0.5), p95: at(0.95) };
  });
  await phone.waitForTimeout(1500);
  const photos = await phone.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r) => r.name.includes("/_next/image"))
      .map((r) => ({ w: Number(new URL(r.name).searchParams.get("w")), kb: Math.round(r.encodedBodySize / 1024) })),
  );
  const { prints } = await phone.evaluate(() => window.__midnight.probe("photos"));
  const report = {
    network: "slow 4G (1.6 Mbps, 150 ms)",
    cpu: `${CPU}x`,
    uploadedMB: sizes.map((s) => Number((s / 1024 / 1024).toFixed(1))),
    fcpMs: Math.round(vitals.fcp),
    lcpMs: Math.round(vitals.lcp),
    cls: Number(vitals.cls.toFixed(4)),
    readyMs,
    gateOpenMs,
    photoLine: frames,
    photosFetched: photos.length,
    photoKB: photos.map((p) => p.kb),
    photoWidths: [...new Set(photos.map((p) => p.w))],
    printsReady: prints.filter((p) => p.state === "ready").length,
  };
  console.log(JSON.stringify(report));
  await her.close();

  expect(Math.min(...sizes), "the test photos are phone-sized").toBeGreaterThan(1.5 * 1024 * 1024);
  expect(vitals.lcp, "main content visible").toBeLessThan(2500);
  expect(vitals.cls, "layout shift").toBeLessThan(0.1);
  expect(gateOpenMs, "the gate opens at once").toBeLessThan(1000);
  expect(frames.median, "photo line median frame").toBeLessThanOrEqual(50);
  // She is shown sized-down copies, never the uploaded originals.
  expect(Math.max(...photos.map((p) => p.kb)), "largest photo sent to her, KB").toBeLessThan(400);
});
