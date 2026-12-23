"use client";
// Shown when the database cannot be reached: gentle, never a crash, never
// anything from the wish.

export default function LoadError() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-sky-ink px-6 text-center text-text-light">
      <h1 className="font-display text-title">This couldn&apos;t load just now</h1>
      <p className="max-w-sm text-body text-text-light/80">The night is still waiting. Try again in a moment.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex min-h-11 items-center rounded-full border-2 border-text-light px-6 text-body font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-glow"
      >
        Try again
      </button>
    </main>
  );
}
