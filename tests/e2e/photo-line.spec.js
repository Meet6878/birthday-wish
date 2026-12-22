// Scene 3, the photo line: developing at the centre, bulbs, loading ahead,
// failed photos, shapes and counts, and the full view (open and every way to close).
import { nextKey, test, expect, VIEWPORTS, openStory, openGate, scrollToY, snapshot, yFor } from "./helpers";
import { photoPlan } from "@/lib/pacing";

const probe = (page) => page.evaluate(() => window.__midnight.probe("photos"));
const restLocal = (count, i) => {
  const { arrive, leave } = photoPlan(count).prints[i];
  return { mid: (arrive + leave) / 2, end: leave, before: arrive - photoPlan(count).move * 0.6 };
};
async function goTo(page, local, wait = 1000) {
  await scrollToY(page, await yFor(page, "photos", local), { wait });
}
// Prints swing after a jump; measure them once they hang still.
const stillPrints = (page) => expect.poll(async () => (await probe(page)).swing, { timeout: 8000 }).toBeLessThan(0.15);
const printBox = (page, i) => page.locator(`[data-print="${i}"] [data-photo]`).boundingBox();

for (const [name, viewport] of [
  ["390x844", VIEWPORTS["390x844"]],
  ["1440x900", VIEWPORTS["1440x900"]],
]) {
  test(`each print develops at the centre as its bulb lights, and scrolling back undoes it (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page);
    await openGate(page);
    const count = 8;
    await goTo(page, 0);
    let state = await probe(page);
    expect(state.prints.every((p) => p.blank === 1 && p.tone === 1)).toBe(true);
    expect(state.bulbs.every((b) => b === 0)).toBe(true);

    for (const i of [0, 3, 7]) {
      await goTo(page, restLocal(count, i).before);
      state = await probe(page);
      expect(state.prints[i].blank, `print ${i} before the centre`).toBeGreaterThan(0.5);
      await goTo(page, restLocal(count, i).end, 1200);
      state = await probe(page);
      expect(state.prints[i].state).toBe("ready");
      expect(state.prints[i].blank, `print ${i} at the centre`).toBe(0);
      expect(state.prints[i].tone).toBe(0);
      expect(state.bulbs[i]).toBe(1);
      if (i < count - 1) expect(state.prints[i + 1].blank).toBe(1);
      await stillPrints(page);
      const box = await printBox(page, i);
      expect(Math.abs(box.x + box.width / 2 - viewport.width / 2), `print ${i} centred`).toBeLessThan(6);
    }
    await goTo(page, 0, 1200);
    state = await probe(page);
    expect(state.prints.every((p) => p.blank === 1 && p.tone === 1)).toBe(true);
    expect(state.bulbs.every((b) => b === 0)).toBe(true);
  });
}

test("the next photos start loading before she reaches them", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS["390x844"]);
  await openStory(page, "/w/demo/fifteen-photos");
  let state = await probe(page);
  expect(state.prints.filter((p) => p.eager)).toHaveLength(2);
  await openGate(page);
  // One screen before the scene, the third one starts.
  await scrollToY(page, (await yFor(page, "name", 1)) + 300, { wait: 300 });
  state = await probe(page);
  expect(state.prints.filter((p) => p.eager).length).toBeGreaterThanOrEqual(3);
  for (const i of [0, 5, 10]) {
    await goTo(page, restLocal(15, i).before, 600);
    state = await probe(page);
    // Three ahead of the print coming in are already loading.
    expect(state.prints.slice(0, Math.min(15, i + 4)).every((p) => p.eager), `ahead of print ${i}`).toBe(true);
  }
});

test("a photo that fails stays a blank print with its caption; the rest develop", async ({ page, consoleErrors }) => {
  await page.setViewportSize(VIEWPORTS["390x844"]);
  await page.route(/latte\.jpg/, (route) => route.abort());
  await openStory(page);
  await openGate(page);
  await goTo(page, restLocal(8, 1).end, 1400);
  const failed = page.locator('[data-print="1"]');
  await expect(failed).toHaveAttribute("data-state", "failed");
  expect(await failed.locator(".print-wait").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(failed.locator(".print-caption")).toHaveText("The café where they know your order");
  await expect(failed.locator(".print-caption")).toBeVisible();
  await expect(page.locator('[data-print="0"]')).toHaveAttribute("data-state", "ready");
  // The aborted request is the only console error.
  const unexpected = consoleErrors.filter((e) => !/Failed to load resource|ERR_FAILED/.test(e));
  consoleErrors.length = 0;
  expect(unexpected).toEqual([]);
});

for (const [variant, count] of [
  ["one-photo", 1],
  ["two-photos", 2],
  ["default", 8],
  ["fifteen-photos", 15],
]) {
  for (const [name, viewport] of [
    ["360x800", VIEWPORTS["360x800"]],
    ["1440x900", VIEWPORTS["1440x900"]],
    ["844x390", { width: 844, height: 390 }],
  ]) {
    test(`${count} photo${count > 1 ? "s" : ""} of mixed shapes fit at rest (${name})`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openStory(page, variant === "default" ? "/w/demo" : `/w/demo/${variant}`);
      await openGate(page);
      const indices = count > 3 ? [0, Math.floor(count / 2), count - 1] : [...Array(count).keys()];
      for (const i of indices) {
        await goTo(page, restLocal(count, i).end, 1100);
        await stillPrints(page);
        const card = await page.locator(`[data-print="${i}"] .print`).boundingBox();
        expect(card.y, `print ${i} top`).toBeGreaterThanOrEqual(0);
        expect(card.y + card.height, `print ${i} bottom`).toBeLessThanOrEqual(viewport.height);
        expect(card.x, `print ${i} left`).toBeGreaterThanOrEqual(0);
        expect(card.x + card.width, `print ${i} right`).toBeLessThanOrEqual(viewport.width);
        const caption = await page.locator(`[data-print="${i}"] .print-caption`).boundingBox();
        expect(caption.y + caption.height).toBeLessThanOrEqual(card.y + card.height + 2); // sub-pixel and a last trace of swing
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    });
  }
}

test.describe("full view", () => {
  test.use({ viewport: VIEWPORTS["390x844"] });

  async function openPrint(page, i = 1) {
    await goTo(page, restLocal(8, i).end, 1200);
    const before = (await snapshot(page)).y;
    // Tap where the print is: locator.click() scrolls things inside a sticky
    // stage "into view" even when they are fully on screen, and a tap never does.
    const box = await page.locator(`[data-print="${i}"] .print`).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(".lightbox")).toHaveAttribute("open", "");
    await page.waitForTimeout(900);
    return before;
  }
  async function expectClosed(page, before, i = 1, how = "") {
    await expect(page.locator(".lightbox")).not.toHaveAttribute("open", "");
    await page.waitForTimeout(200);
    expect((await snapshot(page)).y, `back in the same place (${how})`).toBe(before);
    await expect(page.locator(`[data-print="${i}"] [data-photo]`)).toBeVisible();
  }

  test("a tap opens the whole photo, uncropped, with caption and date; a tap closes it", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const before = await openPrint(page, 2);
    const frame = await page.locator("[data-frame]").boundingBox();
    // Tulips are 1066 × 1600: the full view keeps that shape, not the print's crop.
    expect(frame.width / frame.height).toBeCloseTo(1066 / 1600, 2);
    expect(frame.height).toBeLessThanOrEqual(844);
    await expect(page.locator(".lightbox-caption")).toHaveText("First tulips of the season");
    await expect(page.locator(".lightbox-date")).toHaveText("12 March 2026");
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.mouse.click(195, 420);
    await expectClosed(page, before, 2);
    await expect(page.locator('[data-print="2"] .print')).toBeFocused();
  });

  test("Esc, the wheel, a scroll key and a swipe each close it, and the page never moves", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    let before = await openPrint(page);
    await page.keyboard.press("Escape");
    await expectClosed(page, before, 1, "Esc");

    before = await openPrint(page);
    await page.mouse.move(195, 420);
    await page.mouse.wheel(0, 300);
    await expectClosed(page, before, 1, "wheel");

    before = await openPrint(page);
    await page.keyboard.press("PageDown");
    await expectClosed(page, before, 1, "PageDown");

    before = await openPrint(page);
    await page.mouse.move(195, 400);
    await page.mouse.down();
    await page.mouse.move(195, 450, { steps: 4 });
    // The photo follows the finger while it drags.
    const dragged = await page.locator("[data-frame]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
    expect(dragged).toBeGreaterThan(30);
    await page.mouse.move(195, 560, { steps: 4 });
    await page.mouse.up();
    await expectClosed(page, before, 1, "swipe");
  });

  test("a short drag springs back and keeps it open", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    await openPrint(page);
    await page.mouse.move(195, 400);
    await page.mouse.down();
    await page.mouse.move(195, 430, { steps: 6 });
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(600);
    await expect(page.locator(".lightbox")).toHaveAttribute("open", "");
  });

  test("empty captions and dates leave no blank lines; Hindi captions read right", async ({ page }) => {
    await openStory(page, "/w/demo/no-captions");
    await openGate(page);
    await expect(page.locator('[data-print="0"] .print')).toHaveAttribute("aria-label", "Open photo 1");
    await openPrint(page, 0);
    await expect(page.locator(".lightbox-caption")).toHaveCount(0);
    await expect(page.locator(".lightbox-date")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await openStory(page, "/w/demo/hindi");
    await openGate(page);
    await openPrint(page, 0);
    await expect(page.locator(".lightbox-caption")).toHaveText("तुम्हारी फुलझड़ी, आस्तीन जलने से ठीक पहले");
    await expect(page.locator(".lightbox-caption")).toHaveAttribute("dir", "auto");
  });

  test("keyboard only: Tab brings a print to the centre, Enter opens, Esc closes", async ({ page, browserName }) => {
    await openStory(page);
    await openGate(page);
    await goTo(page, 0.02, 600);
    await page.locator('[data-print="0"] .print').focus(); // as Tab would, from the scene before
    await page.keyboard.press(nextKey(browserName));
    await expect(page.locator('[data-print="1"] .print')).toBeFocused();
    await page.waitForTimeout(1800);
    const at = (await snapshot(page)).local;
    expect(Math.abs(at - restLocal(8, 1).mid)).toBeLessThan(0.03);
    await page.keyboard.press("Enter");
    await expect(page.locator(".lightbox")).toHaveAttribute("open", "");
    await page.waitForTimeout(800);
    await page.keyboard.press("Escape");
    await expect(page.locator(".lightbox")).not.toHaveAttribute("open", "");
    await expect(page.locator('[data-print="1"] .print')).toBeFocused();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: VIEWPORTS["390x844"] });

  test("a column of developed prints; a tap still opens the full view", async ({ page }) => {
    await openStory(page);
    await openGate(page);
    const first = page.locator('[data-print="0"] .print');
    await first.scrollIntoViewIfNeeded();
    const before = (await snapshot(page)).y;
    await first.click();
    await expect(page.locator(".lightbox")).toHaveAttribute("open", "");
    expect(await page.locator("[data-frame]").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await page.keyboard.press("Escape");
    await expect(page.locator(".lightbox")).not.toHaveAttribute("open", "");
    expect((await snapshot(page)).y).toBe(before);
  });
});
