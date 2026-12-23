// A frame-by-frame review of the whole story and the small pages, for looking
// at with fresh eyes (Phase 5 polish). Opt-in: REVIEW=<label> npx playwright
// test review --project=e2e. Every scene at 0, 10, ... 100% of its scroll plus
// the middle of each hand-off, on a phone and a desktop, with one contact sheet
// per scene. Output: screenshots/review/<label>/ (git-ignored).
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, PHONE, openStory, openGate, scrollToY, imagesOnScreen, metrics } from "./helpers.js";

const LABEL = process.env.REVIEW;
const OUT = join(process.cwd(), "screenshots", "review", LABEL || "none");
const STOPS = Array.from({ length: 11 }, (_, i) => i / 10);

test.skip(!LABEL, "set REVIEW=<label> to run the review tour");

async function sheet(browser, dir, files, name, columns) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
  const cells = files
    .map((f) => `<figure><img src="data:image/jpeg;base64,${readFileSync(join(dir, f)).toString("base64")}"><figcaption>${f}</figcaption></figure>`)
    .join("");
  await page.setContent(`<style>
    body{margin:0;padding:10px;background:#1d1d1d;font:12px system-ui;color:#ccc}
    main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:8px}
    figure{margin:0} img{width:100%;display:block;border:1px solid #444} figcaption{padding:2px 0}
  </style><main>${cells}</main>`);
  await page.screenshot({ path: join(dir, `_sheet-${name}.jpg`), fullPage: true, type: "jpeg", quality: 80 });
  await page.close();
}

const SIZES = [
  ["phone", PHONE, 6],
  ["desktop", { viewport: { width: 1440, height: 900 } }, 4],
];

for (const [label, options, columns] of SIZES) {
  test.describe(`review on ${label}`, () => {
    test.use(options);

    test(`the whole story, frame by frame (${label})`, async ({ page, browser }) => {
      test.setTimeout(400_000);
      const dir = join(OUT, label);
      mkdirSync(dir, { recursive: true });
      const shoot = async (name) => {
        await imagesOnScreen(page).catch(() => {});
        const file = `${name}.jpg`;
        await page.screenshot({ path: join(dir, file), type: "jpeg", quality: 82, scale: "css" });
        return file;
      };
      await openStory(page);
      await page.waitForTimeout(1500);
      const gateFiles = [await shoot("00-gate-locked")];
      await openGate(page);
      await page.waitForTimeout(350);
      gateFiles.push(await shoot("00-gate-tap-0350ms"));
      await page.waitForTimeout(2200);
      gateFiles.push(await shoot("00-gate-tap-2550ms"));
      const scenes = await metrics(page);
      for (const [n, scene] of scenes.entries()) {
        const files = n === 0 ? [...gateFiles] : [];
        for (const local of STOPS) {
          const y = await page.evaluate(([i, l]) => window.__midnight.yFor(i, l), [scene.id, local]);
          await scrollToY(page, y, { wait: 950 });
          files.push(await shoot(`${n + 1}-${scene.id}-${String(Math.round(local * 100)).padStart(3, "0")}`));
        }
        if (scene.handoffLength > 0) {
          await scrollToY(page, Math.round(scene.top + scene.activeLength + scene.handoffLength / 2), { wait: 950 });
          files.push(await shoot(`${n + 1}-${scene.id}-handoff`));
        }
        await sheet(browser, dir, files, `${n + 1}-${scene.id}`, columns);
      }
    });

    test(`the small pages (${label})`, async ({ page, consoleErrors }) => {
      const dir = join(OUT, label, "pages");
      mkdirSync(dir, { recursive: true });
      // A believable unlock time: 2 days, 14 h, 5 min and 33 s away.
      const at = Date.now() + ((2 * 24 + 14) * 3600 + 5 * 60 + 33) * 1000;
      const pages = [
        ["home", "/"],
        ["locked", `/w/demo/locked?at=${at}`],
        ["not-found", "/nothing-is-here"],
        ["not-found-wish", "/w/demo/no-such-variant"],
      ];
      for (const [name, path] of pages) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1200);
        await page.screenshot({ path: join(dir, `${name}.jpg`), type: "jpeg", quality: 85, scale: "css" });
      }
      // The locked page: a tap makes a star bloom where she touched.
      await page.goto(`/w/demo/locked?at=${at}`);
      await page.waitForTimeout(800);
      const size = page.viewportSize();
      await page.mouse.click(size.width * 0.3, size.height * 0.78);
      await page.waitForTimeout(280);
      await page.screenshot({ path: join(dir, "locked-tap.jpg"), type: "jpeg", quality: 85, scale: "css" });
      // The database-down page, when the review sets an unreachable one (REVIEW_DOWN=<origin>).
      if (process.env.REVIEW_DOWN) {
        await page.goto(`${process.env.REVIEW_DOWN}/w/abcdefghijkl`);
        await page.getByRole("heading", { name: "This couldn't load just now" }).waitFor({ timeout: 30_000 });
        await page.waitForTimeout(800);
        await page.screenshot({ path: join(dir, "load-error.jpg"), type: "jpeg", quality: 85, scale: "css" });
      }
      // The unknown page answers 404 on purpose.
      const notFound = "Failed to load resource: the server responded with a status of 404 (Not Found)";
      consoleErrors.splice(0, consoleErrors.length, ...consoleErrors.filter((e) => e !== notFound));
    });
  });
}

test.describe("review in reduced motion", () => {
  test.use({ ...PHONE, reducedMotion: "reduce" });
  test("the whole story, a screen at a time (reduced motion, phone)", async ({ page, browser }) => {
    test.setTimeout(180_000);
    const dir = join(OUT, "reduced");
    mkdirSync(dir, { recursive: true });
    await openStory(page);
    await openGate(page);
    // Scroll through a screen at a time: the sky is fixed, so a full-page
    // screenshot would show only its top colour.
    const { height } = page.viewportSize();
    const bottom = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const files = [];
    for (let y = 0, k = 0; ; y = Math.min(bottom, y + height), k++) {
      await scrollToY(page, y, { wait: 500 });
      const file = `rm-${String(k).padStart(2, "0")}.jpg`;
      await page.screenshot({ path: join(dir, file), type: "jpeg", quality: 78, scale: "css" });
      files.push(file);
      if (y >= bottom) break;
    }
    await sheet(browser, dir, files, "reduced", 8);
  });
});
