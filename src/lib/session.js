import "server-only";
// The admin session on the server: read and check the signed cookie, then the
// user and their sessionVersion in MongoDB (a password change signs out other
// devices). Every admin page, action and route handler calls getAdmin() or
// requireAdmin() itself; hiding a link or proxy.js is never the protection.

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import { signSession, verifySession, SESSION_MAX_AGE } from "@/lib/session-token";
import AdminUser from "@/models/AdminUser";

export const SESSION_COOKIE = "bw_admin";
export const SIGNED_OUT = { ok: false, error: "signed-out" };

/** The signed-in admin `{ id, email }`, or null. Read once per request. */
export const getAdmin = cache(async () => {
  const secret = sessionSecret();
  if (!secret) return null;
  const payload = verifySession((await cookies()).get(SESSION_COOKIE)?.value, secret);
  if (!payload || !mongoose.isValidObjectId(payload.uid)) return null;
  await connectDb();
  const user = await AdminUser.findById(payload.uid, { email: 1, sessionVersion: 1 }).lean();
  if (!user || user.sessionVersion !== payload.sv) return null;
  return { id: String(user._id), email: user.email };
});

/** For admin pages: the admin, or a redirect to the login page. */
export async function requireAdmin(next = "/admin") {
  const admin = await getAdmin();
  if (!admin) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  return admin;
}

// Always secure on Vercel (it is always https there); elsewhere follow the
// request, so a plain-http local `npm start` can still sign in.
async function secureCookie() {
  if (process.env.VERCEL) return true;
  const proto = (await headers()).get("x-forwarded-proto");
  return proto ? proto.split(",")[0].trim() === "https" : process.env.NODE_ENV === "production";
}

export async function startSession(user) {
  (await cookies()).set(SESSION_COOKIE, signSession({ uid: String(user._id), sv: user.sessionVersion }, sessionSecret()), {
    httpOnly: true,
    secure: await secureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Only our own admin pages are allowed as a place to return to after login. */
export function safeNext(value) {
  return typeof value === "string" && /^\/admin(\/[\w/-]*)?$/.test(value) && !value.startsWith("/admin/login") ? value : "/admin";
}
