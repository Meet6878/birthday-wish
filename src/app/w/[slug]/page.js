import { Suspense } from "react";
import NightShell from "@/components/wish/NightShell";
import WishPage from "@/components/wish/WishPage";

// /w/[slug]: the empty night sky is the static shell; the wish streams in
// behind it after the server has checked the unlock time (docs/ARCHITECTURE.md §5).
export default function Page({ params }) {
  return (
    <Suspense fallback={<NightShell />}>
      <WishPage params={params} />
    </Suspense>
  );
}
