// Phase 3 showcase (Chromium only): the photo line, lanterns and letter at 0,
// 25, 50, 75 and 100% plus an open photo, on a phone and a desktop, and a
// phone-size video of the whole demo. Output: screenshots/phase3/ (git-ignored).
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test, expect, PHONE, openStory, openGate, scrollToY, imagesOnScreen, snapshot, yFor } from "./helpers.js";
import { photoPlan } from "@/lib/pacing";

const OUT = join(process.cwd(), "screenshots", "phase3");
const SCENES = ["photos", "lanterns", "letter"];
const STOPS = [0, 0.25, 0.5, 0.75, 1];

async function noSidewaysScroll(page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide, "sideways scroll").toBeLessThanOrEqual(0);
}

/** Rows of scenes, columns of stops; the last row holds the open photos. */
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
  test.describe(`middle scenes at ${label}`, () => {
    test.use(options);

    test(`photo line, lanterns and letter at 0/25/50/75/100%, and an open photo (${label})`, async ({ page, browser }) => {
      test.setTimeout(180_000);
      const dir = join(OUT, label);
      mkdirSync(dir, { recursive: true });
      const shoot = async (name, waitForImages = true) => {
        if (waitForImages) await imagesOnScreen(page);
        await noSidewaysScroll(page);
        await page.screenshot({ path: join(dir, `${name}.png`) });
        return `${name}.png`;
      };
      await openStory(page);
      await openGate(page);
      await page.waitForTimeout(1600);
      const rows = [];
      for (const scene of SCENES) {
        const row = [];
        for (const local of STOPS) {
          await scrollToY(page, await yFor(page, scene, local), { wait: 1200 });
          row.push(await shoot(`${scene}-${String(local * 100).padStart(3, "0")}`));
        }
        rows.push(row);
      }
      // The full view of the third print (tall), and of the fourth (wide).
      const plan = photoPlan(8);
      const opened = [];
      for (const i of [2, 3]) {
        await scrollToY(page, await yFor(page, "photos", plan.prints[i].leave), { wait: 1500 });
        opened.push(await shoot(`photo-${i + 1}-at-rest`));
        const box = await page.locator(`[data-print="${i}"] .print`).boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForSelector("[data-frame] img[data-sharp]", { timeout: 10_000 });
        await page.waitForTimeout(900);
        opened.push(await shoot(`photo-${i + 1}-open`, false));
        await page.keyboard.press("Escape");
        await expect(page.locator(".lightbox")).not.toHaveAttribute("open", "");
        await page.waitForTimeout(400);
      }
      rows.push([...opened, null]);
      await sheet(browser, dir, rows, `sheet-${label}.png`);
    });
  });
}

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
  test.setTimeout(240_000);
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
  // The photo line: develop three prints, open the third full screen, swipe it away.
  const plan = photoPlan(8);
  await glide(page, await yFor(page, "photos", plan.prints[2].leave), 9000);
  await page.waitForTimeout(800);
  const print = await page.locator('[data-print="2"] .print').boundingBox();
  await page.touchscreen.tap(print.x + print.width / 2, print.y + print.height / 2);
  await page.waitForTimeout(2600);
  await page.mouse.move(195, 380);
  await page.mouse.down();
  await page.mouse.move(195, 600, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await glide(page, await yFor(page, "photos", 1), 11000);
  // Lanterns: tap the first one open, then let scrolling open the rest.
  await glide(page, await yFor(page, "lanterns", 0.035), 4000);
  const lantern = await page.locator('[data-lantern="0"] [data-lantern-body]').boundingBox();
  await page.touchscreen.tap(lantern.x + lantern.width / 2, lantern.y + lantern.height / 2);
  await page.waitForTimeout(2800);
  await glide(page, await yFor(page, "lanterns", 1), 24000);
  await glide(page, await yFor(page, "letter", 1), 13000);
  await glide(page, await yFor(page, "candle", 0.3), 5000);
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
