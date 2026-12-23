import { test, expect } from "@playwright/test";
import { publicSiteUrl } from "../../src/lib/site-url.js";

test("the configured address wins, without a trailing slash", () => {
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://wish.example.com/" })).toBe("https://wish.example.com");
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://wish.example.com", VERCEL: "1", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe(
    "https://wish.example.com",
  );
});

test("a bare domain gets https", () => {
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "wish.example.com" })).toBe("https://wish.example.com");
});

test("on Vercel, a missing or localhost address falls back to the production domain", () => {
  const vercel = { VERCEL: "1", VERCEL_PROJECT_PRODUCTION_URL: "birthday-wish.vercel.app" };
  expect(publicSiteUrl(vercel)).toBe("https://birthday-wish.vercel.app");
  expect(publicSiteUrl({ ...vercel, NEXT_PUBLIC_SITE_URL: "  " })).toBe("https://birthday-wish.vercel.app");
  expect(publicSiteUrl({ ...vercel, NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toBe("https://birthday-wish.vercel.app");
  expect(publicSiteUrl({ ...vercel, NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000/" })).toBe("https://birthday-wish.vercel.app");
});

test("locally, localhost is kept and nothing set means the browser's own address", () => {
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toBe("http://localhost:3000");
  expect(publicSiteUrl({})).toBe("");
  expect(publicSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("");
});
