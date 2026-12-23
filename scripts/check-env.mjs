// npm run check:env — is the environment ready for the admin side?
// Prints only "set" or "missing" for each name, then "ok" or a plain reason for
// MongoDB and Cloudinary. It never prints a value, a host or a raw error message
// (those can contain credentials). Loaded with `node --env-file-if-exists=.env.local`.

import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

const NAMES = [
  ["MONGODB_URI", true],
  ["SESSION_SECRET", true],
  ["CLOUDINARY_CLOUD_NAME", true],
  ["CLOUDINARY_API_KEY", true],
  ["CLOUDINARY_API_SECRET", true],
  ["NEXT_PUBLIC_SITE_URL", false],
];
const TIMEOUT_MS = 10_000;
const env = (name) => (process.env[name] || "").trim();
let failed = false;

console.log("Environment (.env.local)");
for (const [name, required] of NAMES) {
  let state = env(name) ? "set" : required ? "missing" : "missing (optional)";
  if (name === "SESSION_SECRET" && env(name) && env(name).length < 32) state = "set, but too short (needs at least 32 characters)";
  if (required && state !== "set") failed = true;
  console.log(`  ${name.padEnd(24)} ${state}`);
}

function mongoReason(error) {
  const text = `${error?.name || ""} ${error?.code || ""} ${error?.codeName || ""} ${error?.message || ""}`;
  if (/MongoParseError|Invalid scheme|URI must include/i.test(text)) return "the connection string is not valid (it should start with mongodb+srv:// or mongodb://)";
  if (/bad auth|Authentication failed|AuthenticationFailed|\b18\b/i.test(text)) return "the user name or password inside MONGODB_URI is wrong";
  if (/ENOTFOUND|querySrv|EAI_AGAIN/i.test(text)) return "the cluster address was not found (check the host part of MONGODB_URI, and your internet)";
  if (/ServerSelection|timed out|ETIMEDOUT|ECONNREFUSED/i.test(text))
    return "could not reach the cluster in 10 s (in Atlas, Network Access must allow this computer's IP, and the cluster must be running)";
  return `could not connect (${error?.name || "unknown error"})`;
}

async function checkMongo() {
  if (!env("MONGODB_URI")) return "skipped (MONGODB_URI missing)";
  try {
    await mongoose.connect(env("MONGODB_URI"), { serverSelectionTimeoutMS: TIMEOUT_MS, connectTimeoutMS: TIMEOUT_MS });
    await mongoose.connection.db.admin().ping();
    const admins = await mongoose.connection.db.collection("adminusers").countDocuments({}, { limit: 1 });
    return { ok: true, note: admins ? "admin user exists" : "no admin user yet (run npm run create-admin)" };
  } catch (error) {
    return { ok: false, reason: mongoReason(error) };
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

function cloudinaryReason(error) {
  const code = error?.error?.http_code ?? error?.http_code;
  const text = `${error?.error?.message || ""} ${error?.message || ""} ${error?.code || ""}`;
  if (code === 401 || /api_key|api_secret|signature/i.test(text)) return "the API key or API secret is wrong";
  if (code === 404 || /cloud_name|cloud name/i.test(text)) return "the cloud name was not found";
  if (code === 420 || code === 429) return "Cloudinary says too many requests; try again in a minute";
  if (/ENOTFOUND|ETIMEDOUT|ECONNREFUSED|EAI_AGAIN|timeout/i.test(text)) return "could not reach Cloudinary (check your internet)";
  return `Cloudinary refused the request${code ? ` (HTTP ${code})` : ""}`;
}

async function checkCloudinary() {
  const missing = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].filter((n) => !env(n));
  if (missing.length) return `skipped (${missing.join(", ")} missing)`;
  cloudinary.config({
    cloud_name: env("CLOUDINARY_CLOUD_NAME"),
    api_key: env("CLOUDINARY_API_KEY"),
    api_secret: env("CLOUDINARY_API_SECRET"),
    secure: true,
  });
  try {
    await cloudinary.api.ping({ timeout: TIMEOUT_MS });
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: cloudinaryReason(error) };
  }
}

const report = (label, result) => {
  if (typeof result === "string") {
    failed = true;
    console.log(`  ${label.padEnd(24)} ${result}`);
    return;
  }
  if (!result.ok) failed = true;
  console.log(`  ${label.padEnd(24)} ${result.ok ? "ok" : result.reason}${result.note ? `; ${result.note}` : ""}`);
};

console.log("\nServices");
report("MongoDB", await checkMongo());
report("Cloudinary", await checkCloudinary());
console.log(failed ? "\nSomething needs fixing (see above)." : "\nAll good.");
process.exit(failed ? 1 : 0);
