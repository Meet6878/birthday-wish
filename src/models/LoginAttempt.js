import "server-only";
// Failed sign-ins, counted per hashed key and forgotten after 15 minutes
// (TTL index, so it works on serverless where memory does not last).

import mongoose from "mongoose";

const LoginAttemptSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export default mongoose.models.LoginAttempt || mongoose.model("LoginAttempt", LoginAttemptSchema);
