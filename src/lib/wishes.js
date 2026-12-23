import "server-only";
// Reading wishes. getWishBySlug is cached and returns only what visitors may
// see (status and the live copy). Admin reads are uncached and only ever
// called after the session has been checked.

import { cacheLife, cacheTag } from "next/cache";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { normalizeContent, wishStatus, hasUnpublishedChanges } from "@/lib/wish-content";
import Wish from "@/models/Wish";

export const SLUG_RE = /^[A-Za-z0-9_-]{12}$/;

/** A plain, serialisable copy: ObjectIds → strings, Dates → ISO strings. */
const toPlain = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));

/** { slug, status, live } or null. Never the working copy. */
export async function getWishBySlug(slug) {
  "use cache";
  cacheLife("hours");
  cacheTag(`wish:${slug}`);
  if (!SLUG_RE.test(slug)) return null;
  await connectDb();
  const doc = await Wish.findOne({ slug }, { slug: 1, status: 1, live: 1 }).lean();
  if (!doc) return null;
  return { slug: doc.slug, status: doc.status, live: doc.live ? normalizeContent(toPlain(doc.live)) : null };
}

/** The working copy, for the signed-in admin viewing a draft link. Uncached. */
export async function getDraftContentBySlug(slug) {
  if (!SLUG_RE.test(slug)) return null;
  await connectDb();
  const doc = await Wish.findOne({ slug }, { content: 1 }).lean();
  return doc ? normalizeContent(toPlain(doc.content)) : null;
}

const firstPhoto = (content) => {
  const p = content?.photos?.[0];
  return p ? { url: p.url, width: p.width, height: p.height, focalPoint: p.focalPoint } : null;
};

/** Dashboard rows, newest edit first. */
export async function listWishes(nowMs) {
  await connectDb();
  const docs = await Wish.find({}, { slug: 1, status: 1, "content.name": 1, "content.photos": { $slice: 1 }, "live.unlockAt": 1, "live.unlockTimeZone": 1, editedAt: 1, liveUpdatedAt: 1, updatedAt: 1 })
    .sort({ editedAt: -1 })
    .lean();
  return docs.map((doc) => {
    const plain = toPlain(doc);
    return {
      id: plain._id,
      slug: plain.slug,
      name: plain.content?.name || "",
      photo: firstPhoto(plain.content),
      status: wishStatus(plain, nowMs),
      unlockAt: plain.live?.unlockAt || null,
      unlockTimeZone: plain.live?.unlockTimeZone || null,
      changesNotLive: hasUnpublishedChanges(plain),
      editedAt: plain.editedAt || plain.updatedAt,
    };
  });
}

/** Everything the editor needs. Null when the id is not a wish. */
export async function getWishForEditor(id, nowMs) {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDb();
  const doc = await Wish.findById(id).lean();
  if (!doc) return null;
  const plain = toPlain(doc);
  return {
    id: plain._id,
    slug: plain.slug,
    status: wishStatus(plain, nowMs),
    published: plain.status === "published",
    changesNotLive: hasUnpublishedChanges(plain),
    content: normalizeContent(plain.content),
    editedAt: plain.editedAt,
    liveUpdatedAt: plain.liveUpdatedAt,
  };
}
