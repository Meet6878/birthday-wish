"use client";
// Shown when the database cannot be reached: gentle, never a crash, never
// anything from the wish.

import NightBackdrop from "@/components/wish/NightBackdrop";

export default function LoadError() {
  return (
    <main className="night-page">
      <NightBackdrop />
      <h1 className="font-display text-title">This couldn&apos;t load just now</h1>
      <p className="night-lede text-body">The night is still waiting. Try again in a moment.</p>
      <button type="button" onClick={() => window.location.reload()} className="night-button text-body">
        Try again
      </button>
    </main>
  );
}
