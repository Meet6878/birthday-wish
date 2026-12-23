"use client";
// "Edited 5 minutes ago", ticking each minute. The server renders a plain date
// (it cannot know the reader's clock), the browser takes over after hydration.

import { useSyncExternalStore } from "react";

const subscribe = (tick) => {
  const timer = setInterval(tick, 30_000);
  return () => clearInterval(timer);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;
const serverNow = () => null;
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function relative(iso, now) {
  const minutes = Math.round((Date.parse(iso) - now) / 60_000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
}

export default function RelativeTime({ iso }) {
  const now = useSyncExternalStore(subscribe, minuteNow, serverNow);
  if (!iso) return null;
  return <time dateTime={iso}>{now === null ? iso.slice(0, 10) : relative(iso, now)}</time>;
}
