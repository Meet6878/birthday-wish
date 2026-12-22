// Screenshots of every scene at 0, 50 and 100% on the four test viewports,
// the test-case variants on a phone, no sideways scroll anywhere, and pacing.
// Output: screenshots/ (git-ignored), including contact sheets and pacing.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect, VIEWPORTS, openStory, openGate, scrollToY, imagesOnScreen, metrics } from "./helpers";

const OUT = join(process.cwd(), "screenshots");
const STOPS = [0, 0.5, 1];

async function noSidewaysScroll(page, label) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `sideways scroll: ${label}`).toBeLessThanOrEqual(innerWidth);
}

/** Visits every scene at 0/50/100% and saves a screenshot of each. Returns the file names. */
async function tour(page, dir, { shots = true } = {}) {
  mkdirSync(dir, { recursive: true });
  const files = [];
  const shoot = async (name) => {
    await imagesOnScreen(page);
    await noSidewaysScroll(page, `${dir} ${name}`);
    if (!shots) return;
    const file = `${name}.png`;
    await page.screenshot({ path: join(dir, file) });
    files.push(file);
  };
  await shoot("1-gate-000-locked");
  await openGate(page);
  const scenes = await metrics(page);
  for (const [n, scene] of scenes.entries()) {
    for (const local of STOPS) {
      if (scene.id === "gate" && local === 0) continue;
      const y = await page.evaluate(([i, l]) => window.__midnight.yFor(i, l), [scene.id, local]);
      await scrollToY(page, y, { wait: 900 });
      await shoot(`${n + 1}-${scene.id}-${String(Math.round(local * 100)).padStart(3, "0")}`);
    }
  }
  return files;
}

/** One image of all shots, so a whole tour can be checked at a glance. */
async function contactSheet(browser, dir, files, columns) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
  const cells = files
    .map((f) => {
      const data = readFileSync(join(dir, f)).toString("base64");
      return `<figure><img src="data:image/png;base64,${data}"><figcaption>${f.replace(".png", "")}</figcaption></figure>`;
    })
    .join("");
  await page.setContent(`<style>
    body{margin:0;padding:12px;background:#222;font:12px system-ui;color:#ddd}
    main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:10px}
    figure{margin:0} img{width:100%;display:block;border:1px solid #444} figcaption{padding:3px 0}
  </style><main>${cells}</main>`);
  await page.screenshot({ path: join(dir, "_contact-sheet.png"), fullPage: true });
  await page.close();
}

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test(`every scene at 0/50/100% (${name})`, async ({ page, browser }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(viewport);
    await openStory(page);
    const dir = join(OUT, name);
    const files = await tour(page, dir);
    await contactSheet(browser, dir, files, viewport.width > 900 ? 4 : 7);
  });
}

const CASES = ["hindi", "long-name", "one-photo", "fifteen-photos", "empty", "candle-off"];
for (const variant of CASES) {
  test(`test case ${variant} on a phone`, async ({ page, browser }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(VIEWPORTS["360x800"]);
    await openStory(page, `/w/demo/${variant}`);
    const dir = join(OUT, "cases", variant);
    const files = await tour(page, dir);
    await contactSheet(browser, dir, files, 7);
  });
}

test.describe("reduced motion screens", () => {
  test.use({ reducedMotion: "reduce" });
  test("reduced motion at 390x844", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS["390x844"]);
    await openStory(page);
    const dir = join(OUT, "reduced-390x844");
    mkdirSync(dir, { recursive: true });
    await openGate(page);
    await page.screenshot({ path: join(dir, "full-page.png"), fullPage: true });
    await noSidewaysScroll(page, "reduced motion");
  });
});

test("no sideways scroll on the long name at every viewport", async ({ page }) => {
  test.setTimeout(180_000);
  for (const viewport of Object.values(VIEWPORTS)) {
    await page.setViewportSize(viewport);
    await openStory(page, "/w/demo/long-name");
    await tour(page, join(OUT, "tmp"), { shots: false });
  }
});

test("pacing: screens and scroll time", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS["390x844"]);
  const rows = [];
  for (const variant of ["default", "one-photo", "fifteen-photos"]) {
    await openStory(page, variant === "default" ? "/w/demo" : `/w/demo/${variant}`);
    const scenes = await metrics(page);
    const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
    rows.push({
      variant,
      screens: Math.round(screens * 10) / 10,
      perScene: Object.fromEntries(scenes.map((s) => [s.id, Math.round((s.height / 844) * 100) / 100])),
    });
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "pacing.json"), JSON.stringify(rows, null, 2));
  console.log(JSON.stringify(rows));
  expect(rows[0].screens).toBeGreaterThan(10);
});
