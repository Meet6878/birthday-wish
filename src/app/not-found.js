import Link from "next/link";
import NightBackdrop from "@/components/wish/NightBackdrop";

// Shared by unknown pages, drafts, unpublished and deleted wishes (docs/PRD.md §5).
export default function NotFound() {
  return (
    <main className="night-page">
      <NightBackdrop />
      <h1 className="font-display text-title">Nothing is here</h1>
      <p className="night-lede text-body">This link may have changed, or it is not ready yet.</p>
      <Link href="/" className="night-link text-body">
        Go to the start
      </Link>
    </main>
  );
}
