"use client";
// Shrinks a photo in the browser before upload: decode (HEIC too, where the
// browser can), at most 2560 px on the long edge, JPEG at 0.85. A HEIC the
// browser cannot decode goes up as it is (≤ 10 MB) and Cloudinary converts it.

export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
const RAW_MAX_BYTES = 60 * 1024 * 1024;
const MAX_EDGE = 2560;
const QUALITY = 0.85;

export class PrepareError extends Error {}

export const isHeic = (file) => /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
const looksLikeImage = (file) => file.type.startsWith("image/") || isHeic(file) || /\.(jpe?g|png|webp)$/i.test(file.name);

async function encode(bitmap, width, height) {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
    return canvas.convertToBlob({ type: "image/jpeg", quality: QUALITY });
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
}

/** → { blob, name } ready to upload, or throws PrepareError with a message for her. */
export async function preparePhoto(file) {
  if (!looksLikeImage(file)) throw new PrepareError("This isn't a photo. Use JPEG, PNG, WebP or HEIC.");
  if (file.size > RAW_MAX_BYTES) throw new PrepareError("This file is over 60 MB. Choose a smaller photo.");
  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = null;
  }
  if (!bitmap) {
    if (!isHeic(file)) throw new PrepareError("This photo couldn't be read. Try another file, or save it as JPEG.");
    if (file.size > PHOTO_MAX_BYTES) {
      throw new PrepareError("This HEIC photo is over 10 MB and this browser can't shrink it. Export it as JPEG, or choose a smaller one.");
    }
    return { blob: file, name: file.name };
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const blob = await encode(bitmap, width, height);
  bitmap.close?.();
  if (!blob) throw new PrepareError("This photo couldn't be shrunk. Try another file.");
  if (blob.size > PHOTO_MAX_BYTES) throw new PrepareError("This photo is still over 10 MB after shrinking. Choose a smaller one.");
  return { blob, name: file.name.replace(/\.[^.]+$/, "") + ".jpg" };
}
