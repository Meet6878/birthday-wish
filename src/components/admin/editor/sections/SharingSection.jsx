"use client";
// 7. Sender and sharing: your name and when it appears, her WhatsApp number
// for the reply, and the unlock date, time and time zone (default Asia/Kolkata).

import { useMemo, useState } from "react";
import { LIMITS, whatsappDigits } from "@/lib/schema";
import { DEFAULT_ZONE, formatUnlock, utcToZoned, zonedToUtc } from "@/lib/unlock-time";
import { Section, TextField } from "@/components/admin/editor/Field";
import { useHydrated } from "@/components/admin/editor/useHydrated";

const REVEAL = [
  ["start", "At the start", "“from …” under the gate clock, and the letter is signed."],
  ["end", "At the end", "The letter is not signed; your name appears in the garden."],
  ["never", "Never", "Your name is shown nowhere."],
];

/** Her next birthday (or tomorrow) as the first suggestion for the unlock date. */
function suggestedDate(content, nowMs) {
  const today = utcToZoned(new Date(nowMs).toISOString(), content.unlockTimeZone).slice(0, 10);
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(content.birthDate || "");
  if (content.ageMode === "birthDate" && match) {
    const year = Number(today.slice(0, 4));
    const thisYear = `${year}-${match[1]}-${match[2]}`;
    return thisYear >= today ? thisYear : `${year + 1}-${match[1]}-${match[2]}`;
  }
  return utcToZoned(new Date(nowMs + 86_400_000).toISOString(), content.unlockTimeZone).slice(0, 10);
}

export default function SharingSection({ content, update, errors, nowMs }) {
  const hydrated = useHydrated();
  const zone = content.unlockTimeZone || DEFAULT_ZONE;
  const initial = utcToZoned(content.unlockAt, zone);
  const [locked, setLocked] = useState(Boolean(content.unlockAt));
  const [date, setDate] = useState(initial.slice(0, 10));
  const [time, setTime] = useState(initial.slice(11) || "00:00");
  const zones = useMemo(() => {
    if (!hydrated) return [zone];
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    return [...new Set([DEFAULT_ZONE, zone, ...all])];
  }, [hydrated, zone]);

  const apply = (nextDate, nextTime, nextZone) => {
    setDate(nextDate);
    setTime(nextTime);
    update({ unlockTimeZone: nextZone, unlockAt: nextDate && nextTime ? zonedToUtc(`${nextDate}T${nextTime}`, nextZone) : null });
  };
  const toggle = (on) => {
    setLocked(on);
    if (on) apply(date || suggestedDate(content, nowMs), time || "00:00", zone);
    else update({ unlockAt: null });
  };
  const here = hydrated ? Intl.DateTimeFormat().resolvedOptions().timeZone : null;
  const digits = whatsappDigits(content.replyWhatsApp);

  return (
    <Section id="sharing" number={7} title="Sender and sharing">
      <TextField id="senderName" label="Your name (optional)" value={content.senderName} max={LIMITS.senderName} error={errors.senderName} onChange={(senderName) => update({ senderName })} autoComplete="off" />
      <fieldset className="grid gap-2">
        <legend className="field-label mb-1">When to reveal your name</legend>
        {REVEAL.map(([key, label, note]) => (
          <label key={key} className="choice">
            <input type="radio" name="revealSender" checked={content.revealSender === key} onChange={() => update({ revealSender: key })} />
            <span className="grid gap-0.5">
              <span className="font-semibold">{label}</span>
              <span className="text-sm text-[var(--admin-muted)]">{note}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <TextField
        id="replyWhatsApp"
        label="Her reply goes to this WhatsApp number (optional)"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        value={content.replyWhatsApp}
        error={errors.replyWhatsApp}
        placeholder="+91 XXXXX XXXXX"
        hint={digits ? `She will reply to +${digits}.` : "With the country code. Leave it empty to hide the reply button."}
        onChange={(replyWhatsApp) => update({ replyWhatsApp })}
      />
      <fieldset className="grid gap-3">
        <legend className="field-label mb-1">Unlock time</legend>
        <label className="choice">
          <input type="checkbox" checked={locked} onChange={(e) => toggle(e.target.checked)} />
          <span className="grid gap-0.5">
            <span className="font-semibold">Keep it locked until a set time</span>
            <span className="text-sm text-[var(--admin-muted)]">Before then she sees a countdown, and nothing of the wish is in the page.</span>
          </span>
        </label>
        {locked ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField id="unlockDate" label="Date" type="date" value={date} error={errors.unlockAt} onChange={(v) => apply(v, time, zone)} />
            <TextField id="unlockTime" label="Time" type="time" value={time} onChange={(v) => apply(date, v, zone)} />
            <div className="field sm:col-span-2">
              <label className="field-label" htmlFor="unlockZone">
                Time zone
              </label>
              <select id="unlockZone" className="select" value={zone} onChange={(e) => apply(date, time, e.target.value)} aria-invalid={errors.unlockTimeZone ? "true" : undefined}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              {errors.unlockTimeZone ? <p className="field-error">{errors.unlockTimeZone}</p> : null}
            </div>
            {content.unlockAt ? (
              <p className="field-hint sm:col-span-2" aria-live="polite">
                Opens {formatUnlock(content.unlockAt, zone)} ({zone.replace(/_/g, " ")})
                {here && here !== zone ? `, which is ${formatUnlock(content.unlockAt, here)} where you are` : ""}.
              </p>
            ) : null}
          </div>
        ) : null}
      </fieldset>
    </Section>
  );
}
