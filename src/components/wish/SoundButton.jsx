"use client";
// Always-visible mute toggle. Phase 1 shell: it keeps its state but plays no
// sound yet (the music box arrives in Phase 2).

import { useState } from "react";

export default function SoundButton() {
  const [muted, setMuted] = useState(false);
  return (
    <button
      type="button"
      aria-label="Mute sound"
      aria-pressed={muted}
      onClick={() => setMuted((m) => !m)}
      className="fixed z-30 grid size-11 place-items-center rounded-full text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      style={{
        top: "max(0.5rem, env(safe-area-inset-top))",
        left: "max(0.5rem, env(safe-area-inset-left))",
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor" stroke="none" />
        {muted ? (
          <path d="M16 9.5l5 5m0-5l-5 5" />
        ) : (
          <>
            <path d="M15.5 9.2a4 4 0 010 5.6" />
            <path d="M18 6.8a7.5 7.5 0 010 10.4" />
          </>
        )}
      </svg>
    </button>
  );
}
