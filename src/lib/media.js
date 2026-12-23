import "server-only";
// Uploads: sign, verify, copy and destroy. Cloudinary in real use; the local
// stand-in in media-fake.js when the test server sets MEDIA_FAKE_DIR, so tests
// never reach the real account. Every file of a wish lives under
// birthday-wish/<wishId>/ and nothing outside that place is ever trusted.

import { v2 as cloudinary } from "cloudinary";
import { fakeMedia } from "@/lib/env";
import { LIMITS } from "@/lib/schema";
import * as fake from "@/lib/media-fake";

const ROOT = "birthday-wish";
export const placeFor = (wishId) => `${ROOT}/${wishId}`;

export const KINDS = {
  photo: { resourceType: "image", formats: ["jpg", "png", "webp", "heic"], maxBytes: LIMITS.photoBytes },
  music: { resourceType: "video", formats: ["mp3"], maxBytes: LIMITS.musicBytes },
};

const env = (name) => (process.env[name] || "").trim();
function configure() {
  cloudinary.config({ cloud_name: env("CLOUDINARY_CLOUD_NAME"), api_key: env("CLOUDINARY_API_KEY"), api_secret: env("CLOUDINARY_API_SECRET"), secure: true });
}

// Dynamic folder mode names the place with asset_folder + public_id_prefix
// (`folder` is legacy there); fixed mode uses `folder`. Asked once per instance.
let folderModePromise = null;
function folderMode() {
  configure();
  folderModePromise ??= cloudinary.api
    .config({ settings: true })
    .then((r) => (r?.settings?.folder_mode === "dynamic" ? "dynamic" : "fixed"))
    .catch((error) => {
      folderModePromise = null;
      throw error;
    });
  return folderModePromise;
}
const placeParams = (mode, place) => (mode === "dynamic" ? { asset_folder: place, public_id_prefix: place } : { folder: place });

/** Signed fields for one direct upload from the browser. Only our own parameters are signed. */
export async function signUpload({ kind, wishId }) {
  if (fakeMedia()) return fake.signUpload({ kind, wishId });
  const k = KINDS[kind];
  const params = { timestamp: Math.floor(Date.now() / 1000), allowed_formats: k.formats.join(","), ...placeParams(await folderMode(), placeFor(wishId)) };
  const signature = cloudinary.utils.api_sign_request(params, env("CLOUDINARY_API_SECRET"));
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${env("CLOUDINARY_CLOUD_NAME")}/${k.resourceType}/upload`,
    fields: { ...params, api_key: env("CLOUDINARY_API_KEY"), signature },
    maxBytes: k.maxBytes,
  };
}

const inPlace = (publicId, wishId) =>
  typeof publicId === "string" && publicId.startsWith(`${placeFor(wishId)}/`) && !publicId.includes("..") && publicId.length < 300;

// HEIC is turned into JPEG by Cloudinary on delivery when the URL asks for .jpg.
const deliveryUrl = (secureUrl, format) => (format === "heic" ? secureUrl.replace(/\.heic$/i, ".jpg") : secureUrl);

/**
 * Checks a freshly uploaded file with the provider (exists, in this wish's
 * place, allowed format and size) and returns the trusted url and size.
 */
export async function verifyAsset({ kind, publicId, wishId }) {
  const k = KINDS[kind];
  if (!k || !inPlace(publicId, wishId)) return { ok: false, reason: "not-ours" };
  let info;
  try {
    if (fakeMedia()) info = await fake.resource(publicId);
    else {
      configure();
      info = await cloudinary.api.resource(publicId, { resource_type: k.resourceType });
    }
  } catch (error) {
    if ((error?.error?.http_code ?? error?.http_code) === 404) return { ok: false, reason: "missing" };
    throw error;
  }
  if (!info) return { ok: false, reason: "missing" };
  if (!k.formats.includes(info.format)) return { ok: false, reason: "format" };
  if (info.bytes > k.maxBytes) return { ok: false, reason: "too-big" };
  return { ok: true, url: deliveryUrl(info.secure_url, info.format), width: info.width, height: info.height, bytes: info.bytes };
}

/** Destroys files no copy of the wish uses any more. Failures are logged by code, never thrown. */
export async function destroyAssets(assets) {
  if (!assets.length) return;
  try {
    if (fakeMedia()) return await fake.destroy(assets.map((a) => a.publicId));
    configure();
    for (const kind of Object.keys(KINDS)) {
      const ids = assets.filter((a) => a.kind === kind).map((a) => a.publicId);
      for (let i = 0; i < ids.length; i += 100) {
        await cloudinary.api.delete_resources(ids.slice(i, i + 100), { resource_type: KINDS[kind].resourceType, invalidate: true });
      }
    }
  } catch (error) {
    console.error("media: destroy failed", error?.error?.http_code ?? error?.code ?? "unknown");
  }
}

/** Everything under the wish's place, then the folder itself. */
export async function destroyWishMedia(wishId) {
  const place = placeFor(wishId);
  if (fakeMedia()) return fake.destroyPlace(place);
  configure();
  for (const { resourceType } of Object.values(KINDS)) {
    await cloudinary.api.delete_resources_by_prefix(`${place}/`, { resource_type: resourceType, invalidate: true });
  }
  await cloudinary.api.delete_folder(place).catch((error) => {
    const code = error?.error?.http_code ?? error?.http_code;
    if (code !== 404) console.error("media: folder delete failed", code ?? "unknown");
  });
}

/** Asks whether a file still exists (used by the hand check and tests). */
export async function assetExists({ kind, publicId }) {
  if (fakeMedia()) return Boolean(await fake.resource(publicId));
  configure();
  try {
    await cloudinary.api.resource(publicId, { resource_type: KINDS[kind].resourceType });
    return true;
  } catch (error) {
    if ((error?.error?.http_code ?? error?.http_code) === 404) return false;
    throw error;
  }
}

/** Copies one file into another wish's place (duplicate), returning its new identity. */
export async function copyAsset({ kind, publicId, url }, toWishId) {
  if (fakeMedia()) return fake.copy(publicId, placeFor(toWishId));
  configure();
  const k = KINDS[kind];
  // The delivery URL works as an upload source: Cloudinary fetches it into the new place.
  const result = await cloudinary.uploader.upload(url, { resource_type: k.resourceType, ...placeParams(await folderMode(), placeFor(toWishId)) });
  return { publicId: result.public_id, url: deliveryUrl(result.secure_url, result.format), width: result.width, height: result.height, bytes: result.bytes };
}
