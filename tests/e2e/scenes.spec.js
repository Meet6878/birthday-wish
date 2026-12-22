// Skipped scenes leave no gap, reduced motion drops the tall heights, and the
// locked page sends nothing of the wish.
import { test, expect, openStory, openGate, scrollToY, snapshot, maxScroll, sectionBoxes, settle } from "./helpers";

const SKIPS = {
  empty: ["gate", "name", "photos", "candle", "garden"],
  "no-reasons": ["gate", "name", "photos", "letter", "candle", "garden"],
  "no-letter": ["gate", "name", "photos", "lanterns", "candle", "garden"],
  "candle-off": ["gate", "name", "photos", "lanterns", "letter", "candle", "garden"],
  "all-off": ["gate", "name", "candle", "garden"],
};

for (const [variant, expected] of Object.entries(SKIPS)) {
  test(`skipped scenes leave no gap: ${variant}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openStory(page, `/w/demo/${variant}`);
    await openGate(page);
    const boxes = await sectionBoxes(page);
    expect(boxes.map((b) => b.id)).toEqual(expected);
    for (let i = 1; i < boxes.length; i++) {
      expect(Math.abs(boxes[i].top - (boxes[i - 1].top + boxes[i - 1].height)), `gap before ${boxes[i].id}`).toBeLessThan(1);
    }
    const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    const last = boxes.at(-1);
    expect(Math.abs(docHeight - (last.top + last.height))).toBeLessThan(1);

    // Time is continuous across every boundary (no clock jump), and runs to 6:40.
    for (const box of boxes.slice(1)) {
      await scrollToY(page, Math.round(box.top) - 2);
      const before = (await snapshot(page)).minute;
      await scrollToY(page, Math.round(box.top) + 2);
      const after = (await snapshot(page)).minute;
      expect(Math.abs(after - before), `jump into ${box.id}`).toBeLessThan(0.5);
    }
    await scrollToY(page, await maxScroll(page));
    expect((await snapshot(page)).clock).toBe("6:40 AM");

    if (variant === "candle-off" || variant === "all-off") {
      const bridge = page.locator('[data-scene="candle"]');
      await expect(bridge).toHaveAttribute("data-mode", "bridge");
      expect((await bridge.innerText()).trim(), "the dawn bridge is text-free").toBe("");
    }
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });

  test("scenes are only as tall as their content, complete and still", async ({ page }) => {
    await openStory(page);
    const heights = await page.evaluate(() =>
      [...document.querySelectorAll("[data-scene]")].map((section) => {
        const content = section.querySelector(".scene-stage > *");
        return { id: section.dataset.scene, section: section.offsetHeight, content: content.scrollHeight };
      }),
    );
    for (const h of heights) {
      expect(h.section, h.id).toBeLessThanOrEqual(Math.max(844, h.content) + 1);
      expect(h.section, h.id).toBeGreaterThanOrEqual(844);
    }
    const total = heights.reduce((sum, h) => sum + h.section, 0);
    expect(total / 844, "screens in reduced motion").toBeLessThan(12);

    // Complete picture: every progress bar full, nothing faded, nothing clipped.
    const progress = await page.$$eval("[data-progress]", (bars) => bars.map((b) => getComputedStyle(b).transform));
    expect(progress.every((t) => t === "none")).toBe(true);
    const faded = await page.$$eval("[data-reason], [data-paper], [data-flower], [data-bloom], [data-petals], [data-word], [data-ending], [data-name]", (els) =>
      els.filter((el) => getComputedStyle(el).opacity !== "1" || getComputedStyle(el).transform !== "none").length,
    );
    expect(faded).toBe(0);
    const clipped = await page.$$eval("[data-viewport]", (els) =>
      els.filter((el) => el.querySelector("[data-slide]").offsetHeight > el.clientHeight + 1).length,
    );
    expect(clipped).toBe(0);

    await openGate(page);
    await page.mouse.move(195, 400);
    const smooth = await page.evaluate(async () => {
      let seen = false;
      const watch = () => (seen ||= document.documentElement.classList.contains("lenis-smooth"));
      const timer = setInterval(watch, 10);
      window.scrollBy(0, 0);
      await new Promise((r) => setTimeout(r, 50));
      clearInterval(timer);
      return seen;
    });
    expect(smooth).toBe(false);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 400);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => document.documentElement.classList.contains("lenis-smooth"))).toBe(false);
    expect((await snapshot(page)).y).toBeGreaterThan(1000);

    await scrollToY(page, await maxScroll(page));
    await settle(page);
    const end = await snapshot(page);
    expect(end.clock).toBe("6:40 AM");
    await expect(page.getByRole("button", { name: "Watch again" })).toBeVisible();
  });
});

test.describe("locked", () => {
  test("the HTML holds nothing of the wish before the unlock time", async ({ request }) => {
    const response = await request.get("/w/demo/locked");
    expect(response.ok()).toBe(true);
    const html = await response.text();
    for (const secret of ["Ananya", "Anu", "Kabir", "auto driver", "street dog", "/demo/", "sparkler.jpg", "burned your sleeve", "Diwali from the rooftop", "wa.me"]) {
      expect(html, `locked HTML contains "${secret}"`).not.toContain(secret);
    }
    expect(html).toContain("Something is waiting for you");
  });

  test("the countdown ends and the page opens by itself", async ({ page }) => {
    const at = Date.now() + 4000;
    await page.goto(`/w/demo/locked?at=${at}`);
    await expect(page.locator("[data-countdown]")).toBeVisible();
    await expect(page.locator("[data-story]")).toBeAttached({ timeout: 15_000 });
    await page.waitForSelector('[data-story][data-ready="true"]');
    await expect(page.locator('[data-scene="name"]')).toContainText("Ananya");
  });

  // With Partial Prerendering the shell has already streamed, so Next keeps the
  // 200 status and renders the not-found UI with a noindex tag (Next 16 docs:
  // file-conventions/not-found.md, "Status codes").
  test("an unknown variant shows the not-found page, noindex", async ({ page }) => {
    const response = await page.goto("/w/demo/not-a-variant");
    expect([200, 404]).toContain(response.status());
    await expect(page.getByRole("heading", { name: "Nothing is here" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.locator("[data-story]")).toHaveCount(0);
  });
});
