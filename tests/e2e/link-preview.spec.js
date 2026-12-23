// What a messaging app sees when the link is shared: a generic night-sky card
// and "Something is waiting for you", never her name, photos or words; plus
// the headers that keep wishes out of search results and harden every page.
import { test, expect } from "./helpers.js";

const SECRETS = ["Ananya", "Anu", "Kabir", "/demo/", "auto driver", "sparkler"];

function metaTags(html) {
  const head = html.slice(0, html.indexOf("</head>"));
  const tags = {};
  for (const match of head.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"/g)) tags[match[1]] = match[2];
  return { head, tags };
}

for (const path of ["/w/demo", "/w/demo/locked", "/w/demo/hindi"]) {
  test(`the preview of ${path} is the generic card`, async ({ request }) => {
    const response = await request.get(path);
    const { head, tags } = metaTags(await response.text());
    expect(tags["og:title"]).toBe("Something is waiting for you");
    expect(tags["og:description"]).toBe("Open it when you are ready.");
    expect(tags["og:type"]).toBe("website");
    expect(tags["twitter:card"]).toBe("summary_large_image");
    expect(tags["og:image"]).toMatch(/^https?:\/\/[^/]+\/opengraph-image\.jpg/);
    expect(tags["og:image:width"]).toBe("1200");
    expect(tags["og:image:height"]).toBe("630");
    expect(tags["og:image:alt"]).toContain("Something is waiting for you");
    for (const secret of SECRETS) expect(head, `<head> contains "${secret}"`).not.toContain(secret);
    expect(head).not.toContain("अनन्या");
    // Never indexed: in the page and in the response headers.
    expect(tags.robots).toContain("noindex");
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  });
}

test("the card itself is a small JPEG", async ({ request }) => {
  const { tags } = metaTags(await (await request.get("/w/demo")).text());
  const image = await request.get(new URL(tags["og:image"]).pathname + new URL(tags["og:image"]).search);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/jpeg");
  const bytes = (await image.body()).length;
  expect(bytes).toBeLessThan(300 * 1024);
});

test("robots.txt lets preview crawlers reach wishes but not the admin", async ({ request }) => {
  const text = await (await request.get("/robots.txt")).text();
  expect(text).toContain("Disallow: /admin");
  expect(text).not.toContain("Disallow: /w/");
});

test("every page carries the security headers; the admin is noindex too", async ({ request }) => {
  for (const path of ["/", "/w/demo", "/admin/login"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("SAMEORIGIN");
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'self'");
    expect(headers["permissions-policy"], path).toContain("microphone=(self)");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
  expect((await request.get("/admin/login")).headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect((await request.get("/")).headers()["x-robots-tag"]).toBeUndefined();
});

// The shared helper fails on errors only. A header the browser does not
// understand is a warning on every page (it happened with Permissions-Policy).
test("the browser warns about nothing on these pages", async ({ page }) => {
  const warnings = [];
  page.on("console", (msg) => { if (msg.type() === "warning") warnings.push(msg.text()); });
  for (const path of ["/", "/w/demo", "/w/demo/locked", "/admin/login"]) {
    await page.goto(path);
    await page.waitForTimeout(500);
  }
  expect(warnings).toEqual([]);
});
