import "server-only";
// Before content is saved, every photo and the music must be ours: a demo
// photo, a file this wish already uses, or a fresh upload the provider confirms
// is in this wish's place. URLs and sizes always come from the trusted source,
// never from the browser.

import { DEMO_LIBRARY } from "@/data/demo-wish";
import { isDemoPhoto } from "@/lib/wish-content";
import { verifyAsset } from "@/lib/media";

const DEMO_BY_URL = new Map(Object.values(DEMO_LIBRARY).map((p) => [p.url, p]));

function knownFiles(wish) {
  const photos = new Map();
  for (const content of [wish.content, wish.live]) {
    for (const p of content?.photos || []) if (p.publicId) photos.set(p.publicId, p);
  }
  const uploads = [wish.content?.music, wish.live?.music].filter((m) => m?.kind === "upload" && m.publicId);
  return { photos, musicIds: new Set(uploads.map((m) => m.publicId)) };
}

/**
 * Returns { content } with trusted urls and sizes, or { fieldErrors } naming
 * the photo (or the music) that could not be confirmed.
 */
export async function trustAssets(content, wish) {
  const wishId = String(wish._id);
  const known = knownFiles(wish);
  const fieldErrors = {};
  const photos = [];

  for (const [i, photo] of content.photos.entries()) {
    if (isDemoPhoto(photo)) {
      const demo = DEMO_BY_URL.get(photo.url);
      photos.push({ ...photo, width: demo.width, height: demo.height });
      continue;
    }
    const existing = known.photos.get(photo.publicId);
    if (existing) {
      photos.push({ ...photo, url: existing.url, width: existing.width, height: existing.height });
      continue;
    }
    const check = await verifyAsset({ kind: "photo", publicId: photo.publicId, wishId });
    if (!check.ok) {
      fieldErrors[`photos.${i}`] =
        check.reason === "too-big" ? "This photo is over 10 MB. Remove it and choose a smaller one." : "This photo didn't finish uploading. Remove it and add it again.";
      continue;
    }
    photos.push({ ...photo, url: check.url, width: check.width, height: check.height });
  }

  let music = content.music;
  if (music.kind === "upload") {
    if (known.musicIds.has(music.publicId)) {
      const source = [wish.content?.music, wish.live?.music].find((m) => m?.publicId === music.publicId);
      music = { ...music, url: source.url, bytes: source.bytes };
    } else {
      const check = await verifyAsset({ kind: "music", publicId: music.publicId, wishId });
      if (!check.ok) fieldErrors.music = check.reason === "too-big" ? "Your MP3 is over 8 MB." : "Your MP3 didn't finish uploading. Choose it again.";
      else music = { ...music, url: check.url, bytes: check.bytes };
    }
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  return { content: { ...content, photos, music } };
}
