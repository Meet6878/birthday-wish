// Pure helpers about a wish's content and status, shared by the editor, the
// dashboard and the server actions: the empty and sample content, the publish
// checklist, the dashboard status, and which uploaded files a wish still uses.

import { DEMO_LIBRARY, DEMO_WISH } from "@/data/demo-wish";
import { DEFAULT_ZONE } from "@/lib/unlock-time";
import { graphemeCount } from "@/lib/schema";

export const EMPTY_TEXTS = { happyBirthday: "", candlePrompt: "", flowersLine: "", letterGreeting: "", replyText: "" };

export function emptyContent() {
  return {
    name: "",
    nickname: "",
    relationship: "crush",
    ageMode: "birthDate",
    birthDate: "",
    ageYears: null,
    senderName: "",
    revealSender: "end",
    gateLine: "",
    texts: { ...EMPTY_TEXTS },
    photos: [],
    reasons: [],
    letter: "",
    finalMessage: "",
    music: { kind: "builtin" },
    replyWhatsApp: "",
    unlockAt: null,
    unlockTimeZone: DEFAULT_ZONE,
    theme: "marigold",
    scenes: { photos: true, lanterns: true, letter: true, candle: true },
  };
}

/** Fills keys an older or partial document lacks, so the editor always has every field. */
export function normalizeContent(raw = {}) {
  const base = emptyContent();
  const out = { ...base, ...raw };
  out.texts = { ...base.texts, ...(raw.texts || {}) };
  out.scenes = { ...base.scenes, ...(raw.scenes || {}) };
  out.music = raw.music?.kind ? raw.music : base.music;
  out.photos = (raw.photos || []).map((p) => ({ caption: "", date: "", focalPoint: { x: 0.5, y: 0.5 }, ...p }));
  out.reasons = [...(raw.reasons || [])];
  return out;
}

/** "Start from sample": the made-up demo person and the local demo photos. */
export function sampleContent() {
  const photos = Object.entries(DEMO_LIBRARY)
    .slice(0, 6)
    .map(([key, p]) => ({ ...p, id: `sample-${key}` }));
  return normalizeContent({
    ...emptyContent(),
    name: DEMO_WISH.name,
    nickname: DEMO_WISH.nickname,
    relationship: DEMO_WISH.relationship,
    ageMode: "birthDate",
    birthDate: DEMO_WISH.birthDate,
    senderName: DEMO_WISH.senderName,
    revealSender: DEMO_WISH.revealSender,
    photos,
    reasons: DEMO_WISH.reasons.slice(0, 4),
    letter: DEMO_WISH.letter,
    finalMessage: DEMO_WISH.finalMessage,
  });
}

const DEMO_URLS = new Set(Object.values(DEMO_LIBRARY).map((p) => p.url));
export const isDemoPhoto = (photo) => DEMO_URLS.has(photo?.url) && photo?.publicId === `demo/${photo.url.slice(6, -4)}`;

/** Uploaded files (never demo photos) used by the working copy or the live copy. */
export function assetsInUse(wish) {
  const out = new Map();
  for (const content of [wish?.content, wish?.live]) {
    if (!content) continue;
    for (const p of content.photos || []) if (p.publicId && !isDemoPhoto(p)) out.set(p.publicId, { publicId: p.publicId, kind: "photo" });
    if (content.music?.kind === "upload" && content.music.publicId) out.set(content.music.publicId, { publicId: content.music.publicId, kind: "music" });
  }
  return out;
}

/** Files used before a change and not after it: safe to destroy. */
export function orphanedAssets(before, after) {
  return [...before.values()].filter((a) => !after.has(a.publicId));
}

/** Dashboard status: draft (no live copy), scheduled (unlock in the future) or live. */
export function wishStatus(wish, nowMs) {
  if (wish.status !== "published" || !wish.live) return "draft";
  const unlock = Date.parse(wish.live.unlockAt || "");
  return Number.isFinite(unlock) && unlock > nowMs ? "scheduled" : "live";
}

export function hasUnpublishedChanges(wish) {
  if (wish.status !== "published" || !wish.liveUpdatedAt) return false;
  return Date.parse(wish.editedAt || 0) > Date.parse(wish.liveUpdatedAt);
}

/**
 * What stands between this content and publishing. `blocking` must be fixed;
 * `notes` explain what she will (or won't) see. `section` is the editor section.
 */
export function publishChecklist(content, { uploading = 0, nowMs = Date.now() } = {}) {
  const blocking = [];
  const notes = [];
  const add = (list, section, field, message) => list.push({ section, field, message });

  if (!content.name?.trim()) add(blocking, "her", "name", "Add her name.");
  if (graphemeCount(content.name) > 40) add(blocking, "her", "name", "Her name is longer than 40 characters.");
  if (!content.photos?.length) add(blocking, "photos", "photos", "Add at least one photo.");
  if (uploading > 0) add(blocking, "photos", "photos", `Wait for ${uploading} photo${uploading > 1 ? "s" : ""} to finish uploading.`);
  if (content.ageMode === "typed" && !content.ageYears) add(blocking, "her", "ageYears", "Type her age, or choose another age option.");

  const unlock = Date.parse(content.unlockAt || "");
  if (Number.isFinite(unlock) && unlock <= nowMs) add(notes, "sharing", "unlockAt", "The unlock time has passed, so the link opens straight away.");
  if (!content.unlockAt) add(notes, "sharing", "unlockAt", "No unlock time: the link opens as soon as she taps it.");
  if (content.ageMode === "birthDate" && !content.birthDate) add(notes, "her", "birthDate", "No birth date: the garden grows 24 flowers and shows no number.");
  const reasons = (content.reasons || []).filter((r) => r.trim());
  if (content.scenes?.lanterns !== false && !reasons.length) add(notes, "reasons", "reasons", "No reasons: the lanterns scene is skipped.");
  if (content.scenes?.letter !== false && !content.letter?.trim()) add(notes, "letter", "letter", "No letter: the letter scene is skipped.");
  if (!content.replyWhatsApp?.trim()) add(notes, "sharing", "replyWhatsApp", "No WhatsApp number: the reply button is hidden.");
  if (!content.senderName?.trim()) add(notes, "sharing", "senderName", "No name for you: the wish is not signed.");
  return { blocking, notes, ready: blocking.length === 0 };
}
