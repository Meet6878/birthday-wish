// The admin session token: base64url(payload).base64url(HMAC-SHA256). Pure:
// the secret is passed in, so it can be unit-tested. The cookie itself, and the
// check against the database, live in session.js.

import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_DAYS = 30;
export const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

const mac = (body, secret) => createHmac("sha256", secret).update(body).digest();

/** payload: { uid, sv } — exp is added here. */
export function signSession(payload, secret, nowMs = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(nowMs / 1000) + SESSION_MAX_AGE })).toString("base64url");
  return `${body}.${mac(body, secret).toString("base64url")}`;
}

/** The payload, or null when the token is malformed, forged or expired. */
export function verifySession(token, secret, nowMs = Date.now()) {
  if (typeof token !== "string" || !secret || token.length > 1000) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = mac(body, secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload.uid !== "string" || !Number.isInteger(payload.sv) || !Number.isInteger(payload.exp)) return null;
    return payload.exp * 1000 > nowMs ? payload : null;
  } catch {
    return null;
  }
}
