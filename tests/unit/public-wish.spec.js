// What reaches the browser (src/lib/public-wish.js) and the default copy.
import { test, expect } from "@playwright/test";
import { buildPublicWish, computeAge } from "@/lib/public-wish";
import { COPY } from "@/data/default-copy";
import { DEMO_WISH } from "@/data/demo-wish";
import { getDemoWish, DEMO_VARIANT_IDS } from "@/data/demo-variants";

const at = (iso) => Date.parse(iso);
const NOW = at("2026-12-22T18:00:00Z");

test.describe("age", () => {
  test("counts to the birthday nearest the reference date", () => {
    expect(computeAge("2002-12-23", at("2026-12-22T12:00:00Z"))).toBe(24);
    expect(computeAge("2002-12-23", at("2026-12-30T12:00:00Z"))).toBe(24);
    expect(computeAge("2002-01-02", at("2026-12-30T12:00:00Z"))).toBe(25);
    expect(computeAge("2002-06-15", at("2026-12-14T12:00:00Z"))).toBe(24);
  });

  test("29 February falls on 28 February in other years", () => {
    expect(computeAge("2004-02-29", at("2027-02-28T12:00:00Z"))).toBe(23);
    expect(computeAge("2004-02-29", at("2028-02-29T12:00:00Z"))).toBe(24);
  });

  test("uses the unlock time zone, and falls back when it is invalid", () => {
    // 18:45 UTC on 22 Dec is already 23 Dec in India.
    expect(computeAge("2002-12-23", at("2026-12-22T18:45:00Z"), "Asia/Kolkata")).toBe(24);
    expect(computeAge("2002-12-23", at("2026-12-22T18:45:00Z"), "Not/AZone")).toBe(24);
    expect(computeAge("", NOW)).toBeNull();
    expect(computeAge("2002-13-01", NOW)).toBeNull();
  });

  test("hidden or out of range: no age, 24 flowers", () => {
    expect(buildPublicWish({ ...DEMO_WISH, ageMode: "hidden" }, NOW)).toMatchObject({ age: null, flowerCount: 24 });
    expect(buildPublicWish({ ...DEMO_WISH, birthDate: "1950-01-01" }, NOW)).toMatchObject({ age: null, flowerCount: 24 });
    expect(buildPublicWish(DEMO_WISH, NOW)).toMatchObject({ age: 24, flowerCount: 24 });
  });
});

test.describe("public wish", () => {
  test("never carries storage ids", () => {
    const wish = buildPublicWish(DEMO_WISH, NOW);
    expect(JSON.stringify(wish)).not.toContain("publicId");
    expect(wish).not.toHaveProperty("slug");
    expect(wish).not.toHaveProperty("status");
  });

  test("sender is shown only when named and a place is chosen", () => {
    expect(buildPublicWish(DEMO_WISH, NOW).sender).toEqual({ name: "Kabir", at: "end" });
    expect(buildPublicWish({ ...DEMO_WISH, revealSender: "never" }, NOW).sender).toBeNull();
    expect(buildPublicWish({ ...DEMO_WISH, senderName: "  " }, NOW).sender).toBeNull();
  });

  test("WhatsApp reply needs 8 to 15 digits", () => {
    expect(buildPublicWish({ ...DEMO_WISH, replyWhatsApp: "1234567" }, NOW).reply).toBeNull();
    const reply = buildPublicWish({ ...DEMO_WISH, replyWhatsApp: "+00 12345 67890" }, NOW).reply;
    expect(reply.url).toMatch(/^https:\/\/wa\.me\/001234567890\?text=/);
    expect(buildPublicWish({ ...DEMO_WISH, replyWhatsApp: "1".repeat(16) }, NOW).reply).toBeNull();
  });

  test("empty scenes are switched off", () => {
    const empty = buildPublicWish(getDemoWish("empty"), NOW);
    expect(empty.scenes).toEqual({ photos: true, lanterns: false, letter: false, candle: true });
    const blankLetter = buildPublicWish({ ...DEMO_WISH, letter: " \n\n " }, NOW);
    expect(blankLetter.scenes.letter).toBe(false);
  });

  test("defaults follow the relationship; unknown falls back to crush", () => {
    const friend = buildPublicWish({ ...DEMO_WISH, relationship: "friend", gateLine: "" }, NOW);
    expect(friend.gateLine).toBe(COPY.friend.gateLine);
    const odd = buildPublicWish({ ...DEMO_WISH, relationship: "boss", gateLine: "" }, NOW);
    expect(odd.relationship).toBe("crush");
    expect(odd.gateLine).toBe(COPY.crush.gateLine);
  });

  test("crush copy stays light: no love, mine or forever", () => {
    expect(JSON.stringify(COPY.crush)).not.toMatch(/\b(love|mine|forever)\b/i);
  });

  test("every demo variant builds", () => {
    for (const id of DEMO_VARIANT_IDS) expect(buildPublicWish(getDemoWish(id), NOW).name).toBeTruthy();
    expect(getDemoWish("nope")).toBeNull();
    expect([...getDemoWish("long-name").name]).toHaveLength(40);
  });
});
