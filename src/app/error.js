"use client";
// Unexpected failures anywhere outside the admin (which has its own): the same
// quiet night, a way to try again, and nothing from the error itself (in
// production Next sends only a digest, which the server log can be matched by).

import Link from "next/link";
import NightBackdrop from "@/components/wish/NightBackdrop";

export default function RootError({ retry }) {
  return (
    <main className="night-page">
      <NightBackdrop />
      <h1 className="font-display text-title">Something went wrong</h1>
      <p className="night-lede text-body">The night is still here. Try again in a moment.</p>
      <div className="night-actions">
        <button type="button" onClick={() => retry()} className="night-button text-body">
          Try again
        </button>
        <Link href="/" className="night-link text-sm">
          Go to the start
        </Link>
      </div>
    </main>
  );
}
