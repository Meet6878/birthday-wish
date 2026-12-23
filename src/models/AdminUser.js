import "server-only";
// The one admin user. Created or reset only by `npm run create-admin`
// (scripts/create-admin.mjs writes the same collection and fields).

import mongoose from "mongoose";

const AdminUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Bumped by a password change or reset: every older session cookie stops working.
    sessionVersion: { type: Number, default: 1 },
  },
  { timestamps: true },
);

export default mongoose.models.AdminUser || mongoose.model("AdminUser", AdminUserSchema);
