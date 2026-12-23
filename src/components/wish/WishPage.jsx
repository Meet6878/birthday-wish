import { notFound } from "next/navigation";
import { requestNow } from "@/lib/request-time";
import { getDraftContentBySlug, getWishBySlug, SLUG_RE } from "@/lib/wishes";
import { getAdmin } from "@/lib/session";
import WishView from "@/components/wish/WishView";
import LoadError from "@/components/wish/LoadError";

/**
 * A real wish from MongoDB. Visitors get the live copy; a draft (or an
 * unpublished wish) only renders for the signed-in admin, everyone else gets
 * the shared "not found". Must sit inside <Suspense>.
 */
export default async function WishPage({ params }) {
  const { slug } = await params;
  const now = await requestNow();
  if (!SLUG_RE.test(slug) || !process.env.MONGODB_URI) notFound();

  let wish;
  try {
    wish = await getWishBySlug(slug);
  } catch {
    return <LoadError />;
  }
  if (!wish) notFound();
  if (wish.status === "published" && wish.live) return <WishView wish={wish.live} now={now} />;

  let draft = null;
  try {
    draft = (await getAdmin()) ? await getDraftContentBySlug(slug) : null;
  } catch {
    return <LoadError />;
  }
  if (!draft) notFound();
  return <WishView wish={draft} now={now} />;
}
