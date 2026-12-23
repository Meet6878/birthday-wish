"use client";
// Before the unlock time: a countdown and nothing else. The server sends only
// unlockAt and its own clock, never the wish. At zero, ask the server again
// (and keep asking every 5 s) until it answers with the story. A tap anywhere
// makes a star bloom where she touched (docs/DESIGN.md §6, scene 0).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SHARED_COPY } from "@/data/default-copy";
import NightBackdrop from "@/components/wish/NightBackdrop";

const pad = (n) => String(n).padStart(2, "0");
const MAX_BLOOMS = 6;

function bloomStar(event) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = event.currentTarget;
  if (host.querySelectorAll(".tap-star").length >= MAX_BLOOMS) return;
  const star = document.createElement("span");
  star.className = "tap-star";
  star.setAttribute("aria-hidden", "true");
  star.style.left = `${event.clientX}px`;
  star.style.top = `${event.clientY}px`;
  star.addEventListener("animationend", () => star.remove(), { once: true });
  host.append(star);
}

function spoken({ days, hours, minutes, seconds }) {
  const part = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const parts = [days > 0 ? part(days, "day") : null, part(hours, "hour"), part(minutes, "minute"), part(seconds, "second")];
  return parts.filter(Boolean).join(", ");
}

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

  const left = splitDuration(unlockMs - now);
  const units = [
    left.days > 0 ? { value: pad(left.days), label: "days" } : null,
    { value: pad(left.hours), label: "hours" },
    { value: pad(left.minutes), label: "min" },
    { value: pad(left.seconds), label: "sec" },
  ].filter(Boolean);

  return (
    <main data-locked="" className="night-page" onPointerDown={bloomStar}>
      <NightBackdrop />
      <h1 className="max-w-[16ch] font-display text-display">{SHARED_COPY.lockedTitle}</h1>
      {open ? (
        <p className="text-body" role="status">
          {SHARED_COPY.lockedNow}
        </p>
      ) : (
        <>
          <p className="night-kicker">{SHARED_COPY.lockedSub}</p>
          <div data-countdown className="countdown" role="timer" aria-live="off" aria-label={spoken(left)}>
            {units.map((unit, i) => (
              <div key={unit.label} className="contents" aria-hidden="true">
                {i > 0 ? <span className="countdown-colon" aria-hidden="true">:</span> : null}
                <span className="countdown-unit">
                  <span className="countdown-value">{unit.value}</span>
                  <span className="countdown-label">{unit.label}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
