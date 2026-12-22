// Phase 2 showcase (Chromium only): the four peak scenes at 0, 25, 50, 75 and
// 100% on a phone and a desktop, the garden in every theme, and a phone-size
// video of the whole demo. Output: screenshots/phase2/ (git-ignored).
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test, expect, PHONE, openStory, openGate, scrollToY, imagesOnScreen, snapshot, yFor } from "./helpers.js";

const OUT = join(process.cwd(), "screenshots", "phase2");
const SCENES = ["gate", "name", "candle", "garden"];
const STOPS = [0, 0.25, 0.5, 0.75, 1];

async function noSidewaysScroll(page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide, "sideways scroll").toBeLessThanOrEqual(0);
}

/** Rows of scenes, columns of stops; the gate row also shows the locked clock first. */
async function sheet(browser, dir, rows, file) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
  const cell = (f) =>
    f
      ? `<figure><img src="data:image/png;base64,${readFileSync(join(dir, f)).toString("base64")}"><figcaption>${f.replace(".png", "")}</figcaption></figure>`
      : "<figure></figure>";
  const html = rows.map((row) => row.map(cell).join("")).join("");
  await page.setContent(`<style>
    body{margin:0;padding:12px;background:#1d1d1d;font:13px system-ui;color:#ccc}
    main{display:grid;grid-template-columns:repeat(${rows[0].length},1fr);gap:10px}
    figure{margin:0} img{width:100%;display:block;border:1px solid #444} figcaption{padding:3px 0}
  </style><main>${html}</main>`);
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  await page.close();
}

for (const [label, options] of [
  ["390x844", PHONE],
  ["1440x900", { viewport: { width: 1440, height: 900 } }],
]) {
  test.describe(`peaks at ${label}`, () => {
    test.use(options);

    test(`gate, name, candle and garden at 0/25/50/75/100% (${label})`, async ({ page, browser }) => {
      test.setTimeout(180_000);
      const dir = join(OUT, label);
      mkdirSync(dir, { recursive: true });
      const shoot = async (name) => {
        await imagesOnScreen(page);
        await noSidewaysScroll(page);
        await page.screenshot({ path: join(dir, `${name}.png`) });
        return `${name}.png`;
      };
      await openStory(page);
      const rows = [[await shoot("gate-locked")]];
      await openGate(page);
      await page.waitForTimeout(1600); // the flip lands and the light spreads
      for (const scene of SCENES) {
        const row = scene === "gate" ? rows[0] : [null];
        for (const local of STOPS) {
          await scrollToY(page, await yFor(page, scene, local), { wait: 1000 });
          row.push(await shoot(`${scene}-${String(local * 100).padStart(3, "0")}`));
        }
        if (scene !== "gate") rows.push(row);
      }
      await sheet(browser, dir, rows, `sheet-${label}.png`);
    });
  });
}

test.describe("garden themes on a phone", () => {
  test.use(PHONE);
  test("marigold, rose and jasmine at 75 and 100%", async ({ page, browser }) => {
    test.setTimeout(120_000);
    const dir = join(OUT, "themes");
    mkdirSync(dir, { recursive: true });
    const rows = [];
    for (const variant of ["", "theme-rose", "theme-jasmine"]) {
      await openStory(page, variant ? `/w/demo/${variant}` : "/w/demo");
      await openGate(page);
      const row = [];
      for (const local of [0.4, 0.75, 1]) {
        await scrollToY(page, await yFor(page, "garden", local), { wait: 1000 });
        const file = `${variant || "theme-marigold"}-${String(local * 100).padStart(3, "0")}.png`;
        await page.screenshot({ path: join(dir, file) });
        row.push(file);
      }
      rows.push(row);
    }
    await sheet(browser, dir, rows, "sheet-themes.png");
  });
});

/** Scrolls at a steady pace with animation frames, like a slow thumb. */
function glide(page, to, ms) {
  return page.evaluate(
    ([target, duration]) =>
      new Promise((resolve) => {
        const from = window.scrollY;
        const start = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - start) / duration);
          const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
          window.scrollTo(0, from + (target - from) * eased);
          if (k < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [to, ms],
  );
}

test("a phone-size video of the whole demo", async ({ browser }) => {
  test.setTimeout(180_000);
  const dir = join(OUT, "video-tmp");
  // The video frame must match the viewport: a larger size only pads it with grey.
  const context = await browser.newContext({ ...PHONE, recordVideo: { dir, size: PHONE.viewport } });
  const page = await context.newPage();
  await openStory(page);
  await page.waitForTimeout(1500);
  const gate = await page.locator('[data-scene="gate"] button').boundingBox();
  await page.touchscreen.tap(gate.x + gate.width * 0.62, gate.y + gate.height * 0.42);
  await page.waitForTimeout(2600);

  await glide(page, await yFor(page, "name", 0.45), 5500);
  await page.mouse.move(60, 380);
  await page.mouse.move(330, 420, { steps: 40 }); // a finger through the name
  await page.mouse.move(400, 900);
  await glide(page, await yFor(page, "name", 1), 3500);
  await glide(page, await yFor(page, "lanterns", 0), 9000);
  await glide(page, await yFor(page, "letter", 0), 6000);
  await glide(page, await yFor(page, "candle", 0.3), 6500);
  await page.waitForTimeout(1500);
  await page.locator("[data-flame-button]").tap();
  await expect.poll(async () => (await snapshot(page)).auto, { timeout: 15_000 }).toBe("done");
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await glide(page, end, 7000);
  await page.waitForTimeout(3500);
  expect((await snapshot(page)).clock).toBe("6:40 AM");

  const video = page.video();
  await context.close();
  await video.saveAs(join(OUT, "demo-phone.webm"));
  rmSync(dir, { recursive: true, force: true });
});
