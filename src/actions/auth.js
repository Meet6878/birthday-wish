"use server";
// Sign in, sign out and change password. Sign-in is rate-limited and gives the
// same message (after the same scrypt work) for a wrong email and a wrong
// password. There is no sign-up: the admin is made by `npm run create-admin`.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connectDb } from "@/lib/db";
import { missingEnv } from "@/lib/env";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { clearFailedLogins, clientIp, loginWait, recordFailedLogin } from "@/lib/rate-limit";
import { emailSchema, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/schema";
import { endSession, getAdmin, safeNext, startSession } from "@/lib/session";
import AdminUser from "@/models/AdminUser";

const NO_MATCH = "That email and password don't match.";
const tooMany = (minutes) => `Too many tries. Wait ${minutes} minute${minutes === 1 ? "" : "s"}, then try again.`;

export async function login(previous, formData) {
  const rawEmail = String(formData.get("email") ?? "").slice(0, 300);
  const password = String(formData.get("password") ?? "");
  const stay = formData.get("stay") === "1";
  if (missingEnv().length) return { ok: false, email: rawEmail, error: "This site is not set up yet: some environment variables are missing." };

  const email = emailSchema.safeParse(rawEmail);
  const fieldErrors = {};
  if (!email.success) fieldErrors.email = "Type your email, like name@example.com.";
  if (!password) fieldErrors.password = "Type your password.";
  if (password.length > PASSWORD_MAX) fieldErrors.password = NO_MATCH;
  if (Object.keys(fieldErrors).length) return { ok: false, email: rawEmail, fieldErrors };

  const ip = clientIp(await headers());
  const wait = await loginWait(ip, email.data);
  if (wait) return { ok: false, email: rawEmail, error: tooMany(wait), locked: true };

  await connectDb();
  const user = await AdminUser.findOne({ email: email.data }).lean();
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    await recordFailedLogin(ip, email.data);
    const after = await loginWait(ip, email.data);
    return { ok: false, email: rawEmail, error: after ? tooMany(after) : NO_MATCH, locked: Boolean(after) };
  }
  await clearFailedLogins(ip, email.data);
  await startSession(user);
  if (stay) return { ok: true };
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(previous, formData) {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "signed-out" };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors = {};
  if (!current) fieldErrors.current = "Type your current password.";
  if (next.length < PASSWORD_MIN) fieldErrors.next = `Use at least ${PASSWORD_MIN} characters.`;
  else if (next.length > PASSWORD_MAX) fieldErrors.next = `Use at most ${PASSWORD_MAX} characters.`;
  else if (next === current) fieldErrors.next = "Choose a password you haven't used here.";
  if (!fieldErrors.next && confirm !== next) fieldErrors.confirm = "The two new passwords are different.";
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  const ip = clientIp(await headers());
  const wait = await loginWait(ip, admin.email);
  if (wait) return { ok: false, error: tooMany(wait) };

  await connectDb();
  const user = await AdminUser.findById(admin.id);
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    await recordFailedLogin(ip, admin.email);
    return { ok: false, fieldErrors: { current: "That isn't your current password." } };
  }
  user.passwordHash = await hashPassword(next);
  user.sessionVersion += 1; // every other device's cookie stops working
  await user.save();
  await clearFailedLogins(ip, admin.email);
  await startSession(user); // this device stays signed in
  return { ok: true, message: "Password changed. Your other devices are now signed out." };
}
