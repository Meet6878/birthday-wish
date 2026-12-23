// The one zod schema for a wish's content (docs/PRD.md §4), shared by the
// editor and the server. It validates a draft: limits always apply, but a
// draft may be incomplete (no name, no photos). What a wish needs before it can
// be published is the checklist in wish-content.js. Messages are written to be
// shown beside the field.

import { z } from "zod";
import { RELATIONSHIPS } from "@/data/default-copy";
import { THEMES } from "@/data/themes";
import { DEFAULT_ZONE, isValidZone } from "@/lib/unlock-time";

export const LIMITS = {
  name: 40,
  nickname: 30,
  senderName: 40,
  gateLine: 90,
  caption: 80,
  reason: 140,
  reasons: 10,
  photos: 15,
  letter: 2000,
  finalMessage: 200,
  happyBirthday: 40,
  candlePrompt: 80,
  flowersLine: 80,
  letterGreeting: 60,
  replyText: 200,
  photoBytes: 10 * 1024 * 1024,
  musicBytes: 8 * 1024 * 1024,
};

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** Characters as a person counts them (अनन्या is 4, not 6; an emoji is 1). */
export function graphemeCount(text) {
  if (!text) return 0;
  return segmenter ? [...segmenter.segment(text)].length : [...text].length;
}

const text = (max, label = "this") =>
  z
    .string()
    .default("")
    .refine((v) => graphemeCount(v) <= max, `Keep ${label} to ${max} characters or fewer.`);

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;
const validDay = (v) => {
  const m = YMD.exec(v);
  if (!m) return false;
  const [y, mo, d] = m.slice(1).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
};

const optionalDay = z
  .string()
  .default("")
  .refine((v) => v === "" || validDay(v), "Use a real date.");

const birthDate = optionalDay
  .refine((v) => v === "" || Number(v.slice(0, 4)) >= 1900, "Use a year from 1900 on.")
  .refine((v) => v === "" || Date.parse(v) <= Date.now(), "Her birth date can't be in the future.");

/** Digits only, 8 to 15 of them, or empty. Spaces, +, - and brackets are fine to type. */
export const whatsappDigits = (value) => (value || "").replace(/[\s()+.-]/g, "");
const whatsapp = z
  .string()
  .default("")
  .refine((v) => /^\d*$/.test(whatsappDigits(v)), "Use digits only, with the country code (like +91 and 10 digits).")
  .refine((v) => {
    const n = whatsappDigits(v).length;
    return n === 0 || (n >= 8 && n <= 15);
  }, "A WhatsApp number has 8 to 15 digits, including the country code.");

const unit = z.number().min(0).max(1);

export const photoSchema = z.object({
  id: z.string().min(1).max(40),
  url: z.string().min(1).max(500),
  publicId: z.string().min(1).max(300),
  width: z.int().min(1).max(20000),
  height: z.int().min(1).max(20000),
  caption: text(LIMITS.caption, "the caption"),
  date: optionalDay,
  focalPoint: z.object({ x: unit, y: unit }).default({ x: 0.5, y: 0.5 }),
});

export const musicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("builtin") }),
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("upload"),
    url: z.string().min(1).max(500),
    publicId: z.string().min(1).max(300),
    bytes: z.int().min(1).max(LIMITS.musicBytes, "Your MP3 must be 8 MB or smaller."),
    fileName: z.string().max(120).default(""),
  }),
]);

export const contentSchema = z.object({
  name: text(LIMITS.name, "her name"),
  nickname: text(LIMITS.nickname, "the nickname"),
  relationship: z.enum(RELATIONSHIPS).default("crush"),
  ageMode: z.enum(["birthDate", "typed", "hidden"]).default("birthDate"),
  birthDate,
  ageYears: z.int("Type her age as a whole number.").min(1, "Her age starts at 1.").max(120, "Type an age up to 120.").nullable().default(null),
  senderName: text(LIMITS.senderName, "your name"),
  revealSender: z.enum(["start", "end", "never"]).default("end"),
  gateLine: text(LIMITS.gateLine, "the gate line"),
  texts: z
    .object({
      happyBirthday: text(LIMITS.happyBirthday, "this line"),
      candlePrompt: text(LIMITS.candlePrompt, "the candle prompt"),
      flowersLine: text(LIMITS.flowersLine, "the flowers line"),
      letterGreeting: text(LIMITS.letterGreeting, "the greeting"),
      replyText: text(LIMITS.replyText, "the reply text"),
    })
    .default({}),
  photos: z.array(photoSchema).max(LIMITS.photos, `A wish holds up to ${LIMITS.photos} photos.`).default([]),
  reasons: z.array(text(LIMITS.reason, "each reason")).max(LIMITS.reasons, `Up to ${LIMITS.reasons} reasons.`).default([]),
  letter: text(LIMITS.letter, "the letter"),
  finalMessage: text(LIMITS.finalMessage, "the final message"),
  music: musicSchema.default({ kind: "builtin" }),
  replyWhatsApp: whatsapp,
  unlockAt: z
    .string()
    .refine((v) => Number.isFinite(Date.parse(v)), "Pick a full date and time.")
    .nullable()
    .default(null),
  unlockTimeZone: z.string().default(DEFAULT_ZONE).refine(isValidZone, "Pick a time zone from the list."),
  theme: z.enum(Object.keys(THEMES)).default("marigold"),
  scenes: z
    .object({
      photos: z.boolean().default(true),
      lanterns: z.boolean().default(true),
      letter: z.boolean().default(true),
      candle: z.boolean().default(true),
    })
    .default({}),
});

/** { "photos.3.caption": "Keep the caption to 80 characters or fewer." } */
export function fieldErrors(error) {
  const out = {};
  for (const issue of error?.issues || []) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Type the email you signed up with.").max(200));
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 256;
