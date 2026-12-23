// The pure admin modules: password hashing, the session token, the content
// schema, unlock-time conversion, age options, the publish checklist and which
// uploaded files a wish still uses. No database, no network.
import { test, expect } from "@playwright/test";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { signSession, verifySession, SESSION_MAX_AGE } from "@/lib/session-token";
import { contentSchema, fieldErrors, graphemeCount, LIMITS } from "@/lib/schema";
import { formatUnlock, utcToZoned, zonedToUtc } from "@/lib/unlock-time";
import { assetsInUse, emptyContent, hasUnpublishedChanges, orphanedAssets, publishChecklist, sampleContent, wishStatus } from "@/lib/wish-content";
import { buildPublicWish, resolveAge } from "@/lib/public-wish";
import { DEMO_WISH } from "@/data/demo-wish";

const NOW = Date.parse("2026-12-22T18:00:00Z");
const SECRET = "x".repeat(40);

test.describe("password", () => {
  test("hashes with a random salt and verifies only the right password", async () => {
    const a = await hashPassword("correct horse battery");
    const b = await hashPassword("correct horse battery");
    expect(a).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse battery", a)).toBe(true);
    expect(await verifyPassword("correct horse batterY", a)).toBe(false);
    expect(await verifyPassword("anything at all", DUMMY_HASH)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });
});

test.describe("session token", () => {
  test("round-trips, expires and rejects tampering", () => {
    const token = signSession({ uid: "u1", sv: 2 }, SECRET, NOW);
    expect(verifySession(token, SECRET, NOW)).toMatchObject({ uid: "u1", sv: 2 });
    expect(verifySession(token, SECRET, NOW + SESSION_MAX_AGE * 1000 + 1000)).toBeNull();
    expect(verifySession(token, "y".repeat(40), NOW)).toBeNull();
    const [body, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), uid: "u2" })).toString("base64url");
    expect(verifySession(`${forged}.${mac}`, SECRET, NOW)).toBeNull();
    expect(verifySession("", SECRET, NOW)).toBeNull();
    expect(verifySession("garbage", SECRET, NOW)).toBeNull();
  });
});

test.describe("content schema", () => {
  test("counts characters the way people do", () => {
    // Fewer than its 6 code points: joined letters count once (exact clusters depend on the ICU version).
    expect(graphemeCount("अनन्या")).toBeLessThan("अनन्या".length);
    expect(graphemeCount("👩🏽‍💻")).toBe(1);
    const forty = "Alexandrina Victoria Seraphina Montclair";
    expect(contentSchema.safeParse({ ...emptyContent(), name: forty }).success).toBe(true);
    const tooLong = contentSchema.safeParse({ ...emptyContent(), name: `${forty}x` });
    expect(fieldErrors(tooLong.error)).toMatchObject({ name: "Keep her name to 40 characters or fewer." });
  });

  test("checks limits, the age options and the unlock zone", () => {
    const bad = contentSchema.safeParse({
      ...emptyContent(),
      reasons: Array(LIMITS.reasons + 1).fill("a"),
      ageMode: "typed",
      ageYears: 0,
      birthDate: "2999-01-01",
      unlockTimeZone: "Mars/Olympus",
    });
    const errors = fieldErrors(bad.error);
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(["reasons", "ageYears", "birthDate", "unlockTimeZone"]));
    expect(contentSchema.safeParse(sampleContent()).success).toBe(true);
  });
});

test.describe("unlock time", () => {
  test("a wall-clock time in a zone becomes the right instant, and back", () => {
    expect(zonedToUtc("2026-12-23T00:00", "Asia/Kolkata")).toBe("2026-12-22T18:30:00.000Z");
    expect(utcToZoned("2026-12-22T18:30:00.000Z", "Asia/Kolkata")).toBe("2026-12-23T00:00");
    // Across a daylight-saving change (New York springs forward on 8 March 2026).
    expect(zonedToUtc("2026-03-08T12:00", "America/New_York")).toBe("2026-03-08T16:00:00.000Z");
    // The same text on the server and in every browser (no Intl patterns).
    expect(formatUnlock("2026-12-22T18:30:00.000Z", "Asia/Kolkata")).toBe("Wed 23 Dec 2026, 00:00");
    expect(formatUnlock("2026-03-08T16:00:00.000Z", "America/New_York")).toBe("Sun 8 Mar 2026, 12:00");
  });
});

test.describe("age options", () => {
  test("from birth date, typed or hidden", () => {
    expect(resolveAge({ ...DEMO_WISH, ageMode: "birthDate" }, NOW)).toBe(24);
    expect(resolveAge({ ...DEMO_WISH, ageMode: "typed", ageYears: 31 }, NOW)).toBe(31);
    expect(resolveAge({ ...DEMO_WISH, ageMode: "hidden" }, NOW)).toBeNull();
    expect(resolveAge({ ...DEMO_WISH, ageMode: "typed", ageYears: 75 }, NOW)).toBeNull();
    const { ageMode, ...legacy } = DEMO_WISH;
    expect(ageMode).toBe("birthDate");
    expect(resolveAge({ ...legacy, showAge: false }, NOW)).toBeNull();
    expect(buildPublicWish({ ...DEMO_WISH, ageMode: "typed", ageYears: 31 }, NOW)).toMatchObject({ age: 31, flowerCount: 31 });
  });
});

test.describe("publish checklist and status", () => {
  test("blocks only what she cannot do without", () => {
    const empty = publishChecklist(emptyContent(), { nowMs: NOW });
    expect(empty.ready).toBe(false);
    expect(empty.blocking.map((b) => b.field)).toEqual(["name", "photos"]);
    const sample = publishChecklist(sampleContent(), { nowMs: NOW });
    expect(sample.ready).toBe(true);
    expect(publishChecklist(sampleContent(), { uploading: 2, nowMs: NOW }).blocking[0].message).toBe("Wait for 2 photos to finish uploading.");
    expect(publishChecklist({ ...sampleContent(), ageMode: "typed", ageYears: null }, { nowMs: NOW }).ready).toBe(false);
  });

  test("draft, scheduled or live, and unpublished changes", () => {
    const live = { status: "published", live: { unlockAt: null } };
    expect(wishStatus({ status: "draft", live: null }, NOW)).toBe("draft");
    expect(wishStatus(live, NOW)).toBe("live");
    expect(wishStatus({ ...live, live: { unlockAt: new Date(NOW + 60_000).toISOString() } }, NOW)).toBe("scheduled");
    expect(wishStatus({ ...live, live: { unlockAt: new Date(NOW - 60_000).toISOString() } }, NOW)).toBe("live");
    expect(hasUnpublishedChanges({ status: "published", liveUpdatedAt: "2026-12-01T00:00:00Z", editedAt: "2026-12-02T00:00:00Z" })).toBe(true);
    expect(hasUnpublishedChanges({ status: "published", liveUpdatedAt: "2026-12-02T00:00:00Z", editedAt: "2026-12-02T00:00:00Z" })).toBe(false);
  });

  test("files in use: working copy plus live copy, never demo photos", () => {
    const photo = (id) => ({ id, url: `https://res.cloudinary.com/c/image/upload/${id}.jpg`, publicId: `birthday-wish/w1/${id}` });
    const demo = sampleContent().photos[0];
    const before = assetsInUse({ content: { photos: [photo("a"), photo("b"), demo] }, live: { photos: [photo("c")] } });
    expect([...before.keys()].sort()).toEqual(["birthday-wish/w1/a", "birthday-wish/w1/b", "birthday-wish/w1/c"]);
    const after = assetsInUse({ content: { photos: [photo("a")], music: { kind: "upload", publicId: "birthday-wish/w1/song" } }, live: { photos: [photo("c")] } });
    expect(orphanedAssets(before, after).map((a) => a.publicId)).toEqual(["birthday-wish/w1/b"]);
  });
});
