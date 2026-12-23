import "server-only";
// A wish: a working copy (`content`, autosaved by the editor) and the copy
// visitors see (`live`, written only by publish and "Update live wish").
// Field rules are in src/lib/schema.js (zod validates before anything is saved).

import mongoose from "mongoose";

const { Schema } = mongoose;

const PhotoSchema = new Schema(
  {
    id: String,
    url: String,
    publicId: String,
    width: Number,
    height: Number,
    caption: { type: String, default: "" },
    date: { type: String, default: "" },
    focalPoint: { x: { type: Number, default: 0.5 }, y: { type: Number, default: 0.5 } },
  },
  { _id: false },
);

const ContentSchema = new Schema(
  {
    name: { type: String, default: "" },
    nickname: { type: String, default: "" },
    relationship: { type: String, default: "crush" },
    ageMode: { type: String, default: "birthDate" },
    birthDate: { type: String, default: "" },
    ageYears: { type: Number, default: null },
    senderName: { type: String, default: "" },
    revealSender: { type: String, default: "end" },
    gateLine: { type: String, default: "" },
    texts: {
      happyBirthday: { type: String, default: "" },
      candlePrompt: { type: String, default: "" },
      flowersLine: { type: String, default: "" },
      letterGreeting: { type: String, default: "" },
      replyText: { type: String, default: "" },
    },
    photos: { type: [PhotoSchema], default: [] },
    reasons: { type: [String], default: [] },
    letter: { type: String, default: "" },
    finalMessage: { type: String, default: "" },
    music: {
      kind: { type: String, default: "builtin" },
      url: String,
      publicId: String,
      bytes: Number,
      fileName: String,
    },
    replyWhatsApp: { type: String, default: "" },
    unlockAt: { type: Date, default: null },
    unlockTimeZone: { type: String, default: "Asia/Kolkata" },
    theme: { type: String, default: "marigold" },
    scenes: {
      photos: { type: Boolean, default: true },
      lanterns: { type: Boolean, default: true },
      letter: { type: Boolean, default: true },
      candle: { type: Boolean, default: true },
    },
  },
  { _id: false, minimize: false },
);

const WishSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    content: { type: ContentSchema, default: () => ({}) },
    live: { type: ContentSchema, default: null },
    publishedAt: { type: Date, default: null },
    liveUpdatedAt: { type: Date, default: null },
    editedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, minimize: false },
);

export default mongoose.models.Wish || mongoose.model("Wish", WishSchema);
