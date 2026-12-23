import "server-only";
// Login attempts: 5 failures per 15 minutes for one IP + email, and 30 per IP.
// Keys are hashed with SESSION_SECRET, so no IP or email is stored readable.

import { createHash } from "node:crypto";
import { connectDb } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import LoginAttempt from "@/models/LoginAttempt";

const WINDOW_MS = 15 * 60 * 1000;
const PER_EMAIL = 5;
const PER_IP = 30;

const hash = (...parts) => createHash("sha256").update(`${parts.join("\n")}\n${sessionSecret()}`).digest("hex");
const keysFor = (ip, email) => ({ pair: hash("pair", ip, email), ip: hash("ip", ip) });

/** The client's IP as the host reports it (Vercel sets x-forwarded-for). */
export function clientIp(requestHeaders) {
  const forwarded = requestHeaders.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0] : requestHeaders.get("x-real-ip") || "unknown").trim().slice(0, 64);
}

/** Minutes until she may try again, or 0 when allowed. */
export async function loginWait(ip, email) {
  await connectDb();
  const keys = keysFor(ip, email);
  const now = new Date();
  const docs = await LoginAttempt.find({ key: { $in: [keys.pair, keys.ip] }, expiresAt: { $gt: now } }).lean();
  const blocked = docs.filter((d) => (d.key === keys.pair ? d.count >= PER_EMAIL : d.count >= PER_IP));
  if (!blocked.length) return 0;
  const until = Math.max(...blocked.map((d) => d.expiresAt.getTime()));
  return Math.max(1, Math.ceil((until - now.getTime()) / 60000));
}

async function bump(key, now) {
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + WINDOW_MS) } };
  try {
    await LoginAttempt.updateOne({ key }, update, { upsert: true });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    await LoginAttempt.updateOne({ key }, { $inc: { count: 1 } }); // lost an insert race
  }
}

export async function recordFailedLogin(ip, email) {
  await connectDb();
  const keys = keysFor(ip, email);
  const now = new Date();
  // The TTL monitor runs about once a minute: drop expired windows ourselves.
  await LoginAttempt.deleteMany({ key: { $in: [keys.pair, keys.ip] }, expiresAt: { $lte: now } });
  await bump(keys.pair, now);
  await bump(keys.ip, now);
}

export async function clearFailedLogins(ip, email) {
  await connectDb();
  await LoginAttempt.deleteOne({ key: keysFor(ip, email).pair });
}
