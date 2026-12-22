"use client";
// Before the unlock time: a countdown and nothing else. The server sends only
// unlockAt and its own clock, never the wish. At zero, ask the server again
// (and keep asking every 5 s) until it answers with the story.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SHARED_COPY } from "@/data/default-copy";

const pad = (n) => String(n).padStart(2, "0");

function splitDuration(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export default function Locked({ unlockAt, serverNow }) {
  const router = useRouter();
  const unlockMs = Date.parse(unlockAt);
  const [now, setNow] = useState(serverNow);

  // Count on the server's clock: the phone's own clock may be wrong.
  useEffect(() => {
    const offset = serverNow - Date.now();
    const tick = () => setNow(Date.now() + offset);
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [serverNow]);

  const open = now >= unlockMs;
  useEffect(() => {
    if (!open) return;
    router.refresh();
    const retry = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(retry);
  }, [open, router]);

  const { days, hours, minutes, seconds } = splitDuration(unlockMs - now);

  return (
    <main
      data-locked=""
      className="flex min-h-svh flex-col items-center justify-center gap-5 bg-sky-ink px-5 text-center text-text-light"
    >
      <h1 className="font-display text-title">{SHARED_COPY.lockedTitle}</h1>
      {open ? (
        <p className="text-body" role="status">
          {SHARED_COPY.lockedNow}
        </p>
      ) : (
        <>
          <p className="text-sm tracking-widest uppercase opacity-70">{SHARED_COPY.lockedSub}</p>
          <p data-countdown className="font-display text-display tabular-nums" role="timer" aria-live="off">
            {days > 0 ? `${days}d ` : ""}
            {pad(hours)}:{pad(minutes)}:{pad(seconds)}
          </p>
        </>
      )}
    </main>
  );
}
