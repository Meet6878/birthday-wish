import Link from "next/link";

// Shared by unknown pages, drafts, unpublished and deleted wishes (docs/PRD.md §5).
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-title text-text-light">Nothing is here</h1>
      <p className="max-w-sm text-body text-text-light/80">
        This link may have changed, or it is not ready yet.
      </p>
      <Link href="/" className="inline-flex min-h-11 items-center text-body text-text-light underline">
        Go to the start
      </Link>
    </main>
  );
}
