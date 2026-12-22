import { notFound } from "next/navigation";
import { getDemoWish } from "@/data/demo-variants";
import { requestNow } from "@/lib/request-time";
import WishView from "@/components/wish/WishView";

// Resolves the demo (or a test variant) at request time. Must sit inside <Suspense>.
export default async function DemoWishPage({ params, searchParams }) {
  const { variant = "default" } = params ? await params : {};
  const query = searchParams ? await searchParams : {};
  const now = await requestNow();
  const wish = getDemoWish(variant, { at: query?.at });
  if (!wish) notFound();
  return <WishView wish={wish} now={now} />;
}
