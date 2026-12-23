"use server";
// Every change to a wish. Each action checks the session itself first (a
// signed-out call gets { ok: false, error: 'signed-out' } and changes nothing),
// then validates, then writes. Autosave writes only the working copy; publish
// and "Update live wish" copy it to the live copy that visitors see.

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { contentSchema, fieldErrors } from "@/lib/schema";
import { SIGNED_OUT, getAdmin } from "@/lib/session";
import { assetsInUse, emptyContent, isDemoPhoto, orphanedAssets, publishChecklist, sampleContent, wishStatus } from "@/lib/wish-content";
import { trustAssets } from "@/lib/wish-assets";
import { copyAsset, destroyAssets, destroyWishMedia } from "@/lib/media";
import Wish from "@/models/Wish";

const NOT_FOUND = { ok: false, error: "not-found" };
const toPlain = (value) => JSON.parse(JSON.stringify(value));
const tag = (slug) => updateTag(`wish:${slug}`);

/** The wish to act on, or an error result. Session first, always. */
async function load(id) {
  if (!(await getAdmin())) return { error: SIGNED_OUT };
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) return { error: NOT_FOUND };
  await connectDb();
  const wish = await Wish.findById(id);
  return wish ? { wish } : { error: NOT_FOUND };
}

const summary = (wish) => {
  const plain = toPlain(wish.toObject());
  return { status: wishStatus(plain, Date.now()), published: wish.status === "published", changesNotLive: false, editedAt: plain.editedAt };
};

async function newWish(content) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await Wish.create({ slug: nanoid(12), content, editedAt: new Date() });
    } catch (error) {
      if (error?.code !== 11000) throw error; // a slug clash: try another
    }
  }
  throw new Error("wish-create-failed");
}

/** The dashboard's create forms: signed out goes to the login page, else to the new wish's editor. */
export async function startWish(formData) {
  if (!(await getAdmin())) redirect("/admin/login?next=/admin");
  await connectDb();
  const wish = await newWish(formData?.get("sample") === "1" ? sampleContent() : emptyContent());
  redirect(`/admin/wishes/${wish._id}`);
}

export async function saveWish(id, content) {
  const { wish, error } = await load(id);
  if (error) return error;
  const parsed = contentSchema.safeParse(content);
  if (!parsed.success) return { ok: false, error: "invalid", fieldErrors: fieldErrors(parsed.error) };
  const trusted = await trustAssets(parsed.data, wish);
  if (trusted.fieldErrors) return { ok: false, error: "invalid", fieldErrors: trusted.fieldErrors };

  const before = assetsInUse(toPlain(wish.toObject()));
  wish.content = { ...trusted.content, unlockAt: trusted.content.unlockAt ? new Date(trusted.content.unlockAt) : null };
  wish.editedAt = new Date();
  await wish.save();
  const plain = toPlain(wish.toObject());
  await destroyAssets(orphanedAssets(before, assetsInUse(plain)));
  return {
    ok: true,
    editedAt: plain.editedAt,
    changesNotLive: wish.status === "published",
    photos: plain.content.photos,
    music: plain.content.music,
  };
}

async function goLive(id, { mustBeLive }) {
  const { wish, error } = await load(id);
  if (error) return error;
  if (mustBeLive && wish.status !== "published") return { ok: false, error: "not-live" };
  const content = toPlain(wish.content.toObject());
  const valid = contentSchema.safeParse(content);
  const checklist = publishChecklist(content);
  if (!valid.success || !checklist.ready) {
    return { ok: false, error: "not-ready", blocking: checklist.blocking, fieldErrors: valid.success ? {} : fieldErrors(valid.error) };
  }
  const before = assetsInUse(toPlain(wish.toObject()));
  const now = new Date();
  wish.live = wish.content.toObject();
  wish.status = "published";
  wish.publishedAt ??= now;
  wish.liveUpdatedAt = now;
  await wish.save();
  await destroyAssets(orphanedAssets(before, assetsInUse(toPlain(wish.toObject()))));
  tag(wish.slug);
  return { ok: true, slug: wish.slug, ...summary(wish) };
}

export async function publishWish(id) {
  return goLive(id, { mustBeLive: false });
}

export async function updateLiveWish(id) {
  return goLive(id, { mustBeLive: true });
}

export async function unpublishWish(id) {
  const { wish, error } = await load(id);
  if (error) return error;
  const before = assetsInUse(toPlain(wish.toObject()));
  wish.status = "draft";
  wish.live = null;
  wish.liveUpdatedAt = null;
  await wish.save();
  await destroyAssets(orphanedAssets(before, assetsInUse(toPlain(wish.toObject()))));
  tag(wish.slug);
  return { ok: true, ...summary(wish) };
}

export async function duplicateWish(id) {
  const { wish, error } = await load(id);
  if (error) return error;
  const content = toPlain(wish.content.toObject());
  const copy = await newWish({ ...content, photos: [], music: content.music.kind === "upload" ? { kind: "builtin" } : content.music });
  const toId = String(copy._id);
  try {
    // Uploads are copied into the new wish's own place, so deleting either wish never breaks the other.
    const photos = [];
    for (const photo of content.photos) {
      if (isDemoPhoto(photo)) photos.push(photo);
      else photos.push({ ...photo, ...(await copyAsset({ kind: "photo", publicId: photo.publicId, url: photo.url }, toId)), id: nanoid(10) });
    }
    let music = copy.content.music;
    if (content.music.kind === "upload") {
      const moved = await copyAsset({ kind: "music", publicId: content.music.publicId, url: content.music.url }, toId);
      music = { ...content.music, publicId: moved.publicId, url: moved.url, bytes: moved.bytes };
    }
    copy.content = { ...content, photos: photos.map(({ bytes, ...p }) => p), music };
    await copy.save();
  } catch (failure) {
    await destroyWishMedia(toId).catch(() => {});
    await Wish.deleteOne({ _id: copy._id });
    throw failure;
  }
  return { ok: true, id: toId };
}

export async function deleteWish(id) {
  const { wish, error } = await load(id);
  if (error) return error;
  const slug = wish.slug;
  await destroyAssets([...assetsInUse(toPlain(wish.toObject())).values()]);
  await destroyWishMedia(String(wish._id));
  await Wish.deleteOne({ _id: wish._id });
  tag(slug);
  return { ok: true };
}
