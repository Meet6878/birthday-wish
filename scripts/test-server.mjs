// The admin tests' server. It never touches the real database or Cloudinary:
// an in-memory MongoDB (mongodb-memory-server), the fake upload service in a
// temporary folder (MEDIA_FAKE_DIR), dummy Cloudinary values and a random
// session secret, all set explicitly so .env.local can never fill them in.
// It seeds the test admin from BW_TEST_ADMIN_EMAIL / BW_TEST_ADMIN_PASSWORD
// (made per run by playwright.config.mjs), runs `next start` on PORT, and a
// small control server on PORT + 1 that only the tests talk to.

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { hashPassword } from "../src/lib/password.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 3211);
const CONTROL_PORT = PORT + 1;
const email = process.env.BW_TEST_ADMIN_EMAIL;
const password = process.env.BW_TEST_ADMIN_PASSWORD;
if (!email || !password) throw new Error("BW_TEST_ADMIN_EMAIL and BW_TEST_ADMIN_PASSWORD must be set (playwright.config.mjs does this).");

const mongo = await MongoMemoryServer.create();
const uri = mongo.getUri("birthday-wish-test");
const mediaDir = await mkdtemp(path.join(os.tmpdir(), "bw-fake-media-"));
await mongoose.connect(uri);
const db = mongoose.connection.db;

async function seedAdmin() {
  await db.collection("adminusers").deleteMany({});
  const now = new Date();
  await db.collection("adminusers").insertOne({ email, passwordHash: await hashPassword(password), sessionVersion: 1, createdAt: now, updatedAt: now });
}
await seedAdmin();

const env = {
  ...process.env,
  MONGODB_URI: uri,
  SESSION_SECRET: randomBytes(32).toString("hex"),
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  CLOUDINARY_API_SECRET: "test-secret",
  MEDIA_FAKE_DIR: mediaDir,
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
};
const next = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "--port", String(PORT)], { cwd: ROOT, env, stdio: "inherit" });

async function listMedia(dir = mediaDir, prefix = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listMedia(path.join(dir, entry.name), rel)));
    else if (!entry.name.endsWith(".json") && !entry.name.startsWith(".")) out.push(rel);
  }
  return out;
}

const routes = {
  "POST /reset": async () => {
    await db.collection("wishes").deleteMany({});
    await db.collection("loginattempts").deleteMany({});
    await seedAdmin();
    for (const entry of await readdir(mediaDir)) await rm(path.join(mediaDir, entry), { recursive: true, force: true });
    return { ok: true };
  },
  "GET /state": async () => ({ wishes: await db.collection("wishes").countDocuments(), media: await listMedia() }),
  "GET /wish": async (url) => db.collection("wishes").findOne({ slug: url.searchParams.get("slug") }),
  "POST /sessions/expire": async () => {
    await db.collection("adminusers").updateMany({}, { $inc: { sessionVersion: 1 } });
    return { ok: true };
  },
  // Uploads answer this many ms late (0 = normal), until the next reset.
  "POST /slow-uploads": async (url) => {
    await writeFile(path.join(mediaDir, ".slow-ms"), String(Number(url.searchParams.get("ms")) || 0));
    return { ok: true };
  },
  "POST /login-attempts/clear": async () => {
    await db.collection("loginattempts").deleteMany({});
    return { ok: true };
  },
};

const control = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${CONTROL_PORT}`);
  const route = routes[`${req.method} ${url.pathname}`];
  try {
    const body = route ? await route(url) : { error: "unknown" };
    res.writeHead(route ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  } catch (error) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: String(error?.message || error) }));
  }
});
control.listen(CONTROL_PORT, "127.0.0.1");

let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  next.kill("SIGTERM");
  control.close();
  await mongoose.disconnect().catch(() => {});
  await mongo.stop().catch(() => {});
  await rm(mediaDir, { recursive: true, force: true }).catch(() => {});
  process.exit(code);
}
process.on("SIGTERM", () => stop(0));
process.on("SIGINT", () => stop(0));
next.on("exit", (code) => stop(code ?? 1));
