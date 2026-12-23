import "server-only";
// A local stand-in for Cloudinary, used only when the test server sets
// MEDIA_FAKE_DIR (a temporary folder). It behaves like the parts we use:
// signed uploads, size and format limits, resource lookups, copy, delete, and
// HEIC delivered as JPEG. Production never sets the variable; the route that
// fronts it answers 404 without it. A `.slow-ms` file in the folder (written by
// the test control server) makes uploads answer late, like a slow connection.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { LIMITS } from "@/lib/schema";

const MAX = { photo: LIMITS.photoBytes, music: LIMITS.musicBytes };
const FORMATS = { photo: ["jpg", "png", "webp", "heic"], music: ["mp3"] };
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", mp3: "audio/mpeg" };
const URL_ROOT = "/api/fake-media/file/";

// turbopackIgnore: these paths are only known at run time (a temporary test folder).
const root = () => path.resolve(/*turbopackIgnore: true*/ process.env.MEDIA_FAKE_DIR || "/nonexistent");
const inside = (rel) => {
  const full = path.resolve(/*turbopackIgnore: true*/ root(), rel);
  if (!full.startsWith(root() + path.sep)) throw new Error("fake-media: path outside the folder");
  return full;
};
const sign = (kind, wishId, timestamp) =>
  createHmac("sha256", process.env.SESSION_SECRET || "fake").update(`${kind}|${wishId}|${timestamp}`).digest("base64url");

export function signUpload({ kind, wishId }) {
  const timestamp = Math.floor(Date.now() / 1000);
  return { uploadUrl: "/api/fake-media/upload", fields: { kind, wishId, timestamp, signature: sign(kind, wishId, timestamp) }, maxBytes: MAX[kind] };
}

function jpegSize(buf) {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

/** Format and pixel size from the file's first bytes, like the real service reports. */
export function sniff(buf) {
  if (buf.length < 16) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return { format: "jpg", ...jpegSize(buf) };
  if (buf.readUInt32BE(0) === 0x89504e47) return { format: "png", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { format: "webp", width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { format: "webp", width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    const bits = buf.readUInt32LE(21);
    return { format: "webp", width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (buf.toString("ascii", 4, 8) === "ftyp" && /heic|heix|mif1|msf1/.test(buf.toString("ascii", 8, 32))) {
    const at = buf.indexOf("ispe");
    if (at > 0) return { format: "heic", width: buf.readUInt32BE(at + 8), height: buf.readUInt32BE(at + 12) };
    return { format: "heic", width: 1, height: 1 };
  }
  if (buf.toString("ascii", 0, 3) === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return { format: "mp3" };
  return null;
}

const failure = (status, message) => ({ status, body: { error: { message } } });

/** Handles the browser's multipart upload. Returns { status, body } like Cloudinary's JSON. */
export async function receiveUpload(form) {
  const kind = String(form.get("kind") || "");
  const wishId = String(form.get("wishId") || "");
  const timestamp = Number(form.get("timestamp"));
  const given = Buffer.from(String(form.get("signature") || ""));
  const expected = Buffer.from(sign(kind, wishId, timestamp));
  if (!MAX[kind] || !/^[a-f0-9]{24}$/.test(wishId) || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return failure(401, "Invalid Signature");
  }
  if (Math.abs(Date.now() / 1000 - timestamp) > 3600) return failure(401, "Stale request");
  const slowMs = Number(await readFile(inside(".slow-ms"), "utf8").catch(() => 0));
  if (slowMs > 0) await new Promise((resolve) => setTimeout(resolve, Math.min(slowMs, 10_000)));
  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") return failure(400, "Missing required parameter - file");
  if (file.size > MAX[kind]) return failure(400, `File size too large. Got ${file.size}. Maximum is ${MAX[kind]}.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const info = sniff(buf);
  if (!info || !FORMATS[kind].includes(info.format)) return failure(400, "Invalid image file");

  const publicId = `birthday-wish/${wishId}/${randomBytes(8).toString("hex")}`;
  const meta = {
    public_id: publicId,
    format: info.format,
    bytes: buf.length,
    width: info.width || 0,
    height: info.height || 0,
    resource_type: kind === "music" ? "video" : "image",
    secure_url: `${URL_ROOT}${publicId}.${info.format}`,
  };
  await mkdir(path.dirname(inside(publicId)), { recursive: true });
  await writeFile(inside(`${publicId}.${info.format}`), buf);
  await writeFile(inside(`${publicId}.json`), JSON.stringify(meta));
  return { status: 200, body: meta };
}

export async function resource(publicId) {
  try {
    return JSON.parse(await readFile(inside(`${publicId}.json`), "utf8"));
  } catch {
    return null;
  }
}

export async function destroy(publicIds) {
  for (const id of publicIds) {
    const meta = await resource(id);
    if (!meta) continue;
    await rm(inside(`${id}.${meta.format}`), { force: true });
    await rm(inside(`${id}.json`), { force: true });
  }
}

export async function destroyPlace(place) {
  await rm(inside(place), { recursive: true, force: true });
}

export async function copy(publicId, place) {
  const meta = await resource(publicId);
  if (!meta) throw new Error("fake-media: copy source missing");
  const newId = `${place}/${randomBytes(8).toString("hex")}`;
  await mkdir(inside(place), { recursive: true });
  await copyFile(inside(`${publicId}.${meta.format}`), inside(`${newId}.${meta.format}`));
  const next = { ...meta, public_id: newId, secure_url: `${URL_ROOT}${newId}.${meta.format}` };
  await writeFile(inside(`${newId}.json`), JSON.stringify(next));
  const url = meta.format === "heic" ? next.secure_url.replace(/\.heic$/, ".jpg") : next.secure_url;
  return { publicId: newId, url, width: next.width, height: next.height, bytes: next.bytes };
}

/** GET /api/fake-media/file/<publicId>.<ext>: the stored file, or a stock JPEG for a HEIC asked as .jpg. */
export async function readForUrl(rel) {
  const match = /^(birthday-wish\/[a-f0-9]{24}\/[a-f0-9]{16})\.(jpg|png|webp|heic|mp3)$/.exec(rel);
  if (!match) return null;
  const meta = await resource(match[1]);
  if (!meta) return null;
  if (match[2] === "jpg" && meta.format === "heic") {
    return { body: await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "public/demo/latte.jpg")), type: TYPES.jpg };
  }
  if (match[2] !== meta.format) return null;
  return { body: await readFile(inside(rel)), type: TYPES[meta.format] };
}
