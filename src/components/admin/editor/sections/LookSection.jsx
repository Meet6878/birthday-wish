"use client";
// 6. Look and sound: theme (with small previews), music (built-in, her own
// MP3 up to 8 MB, or none) and which middle scenes appear.

import { useState } from "react";
import { THEMES } from "@/data/themes";
import { Section } from "@/components/admin/editor/Field";
import { sendFile, signUpload } from "@/components/admin/editor/photos/upload";

const THEME_NAMES = { marigold: "Marigold", rose: "Rose", jasmine: "Jasmine" };
const MUSIC = [
  ["builtin", "Built-in music box", "A soft original tune that follows the night."],
  ["upload", "My own MP3", "Up to 8 MB."],
  ["none", "No music", "Silent. The sound button is hidden."],
];
const SCENES = [
  ["photos", "Photo line", "Your photos on a string of lights."],
  ["lanterns", "Lanterns", "Each reason on a lantern."],
  ["letter", "Letter", "Your letter, inked in line by line."],
  ["candle", "Candle", "She blows out a candle before sunrise."],
];
const MP3_MAX = 8 * 1024 * 1024;

function ThemePreview({ theme }) {
  const t = THEMES[theme];
  return (
    <svg viewBox="0 0 120 64" className="h-12 w-24 flex-none rounded-lg sm:h-16 sm:w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${theme}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3b98d" />
          <stop offset="1" stopColor="#fbe9c9" />
        </linearGradient>
      </defs>
      <rect width="120" height="64" fill={`url(#sky-${theme})`} />
      <ellipse cx="60" cy="70" rx="80" ry="22" fill="#7d8f5a" />
      {[20, 42, 64, 86, 104].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={60} x2={x} y2={44 - (i % 2) * 4} stroke="#4f6e41" strokeWidth="1.5" />
          <circle cx={x} cy={42 - (i % 2) * 4} r="6" fill={t.accent} />
          <circle cx={x} cy={42 - (i % 2) * 4} r="2.2" fill={t.ink} opacity="0.6" />
        </g>
      ))}
    </svg>
  );
}

function MusicUpload({ wishId, music, onUploaded, onSignedOut, error }) {
  const [job, setJob] = useState(null); // { progress } | { error }
  const choose = async (file) => {
    if (!/\.mp3$/i.test(file.name) && file.type !== "audio/mpeg") return setJob({ error: "Choose an MP3 file." });
    if (file.size > MP3_MAX) return setJob({ error: "This MP3 is over 8 MB. Choose a shorter or smaller one." });
    setJob({ progress: 0 });
    try {
      const signed = await signUpload("music", wishId);
      const result = await sendFile(signed, file, file.name, { onProgress: (progress) => setJob({ progress }) });
      onUploaded({ kind: "upload", url: result.secure_url, publicId: result.public_id, bytes: result.bytes, fileName: file.name.slice(0, 120) });
      setJob(null);
    } catch (failure) {
      if (failure.code === "signed-out") onSignedOut();
      setJob({ error: failure.message || "The upload failed. Try again." });
    }
  };
  return (
    <div className="grid gap-2 pl-8">
      {music.kind === "upload" && music.url ? (
        <div className="grid gap-2">
          <p className="text-sm" dir="auto">
            {music.fileName || "Your MP3"}
          </p>
          <audio controls preload="none" src={music.url} className="w-full" />
        </div>
      ) : null}
      <label className="btn btn-small cursor-pointer justify-self-start focus-within:outline-3 focus-within:outline-[var(--admin-focus)]">
        {music.url ? "Replace MP3" : "Choose MP3"}
        <input
          type="file"
          accept="audio/mpeg,.mp3"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.[0]) choose(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>
      {job && "progress" in job ? (
        <div className="progress" role="progressbar" aria-label="MP3 upload" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(job.progress * 100)}>
          <span style={{ width: `${Math.max(4, job.progress * 100)}%` }} />
        </div>
      ) : null}
      {job?.error || error ? (
        <p className="field-error" role="alert">
          {job?.error || error}
        </p>
      ) : null}
    </div>
  );
}

export default function LookSection({ content, update, errors, wishId, onSignedOut }) {
  const music = content.music;
  // "My own MP3" chosen but nothing uploaded yet: the wish keeps its current music until one arrives.
  const [wantUpload, setWantUpload] = useState(false);
  const chosen = wantUpload && music.kind !== "upload" ? "upload" : music.kind;
  const pick = (kind) => {
    setWantUpload(kind === "upload");
    if (kind !== "upload") update({ music: { kind } });
  };
  return (
    <Section id="look" number={6} title="Look and sound">
      <fieldset className="grid gap-2">
        <legend className="field-label mb-1">Theme</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.keys(THEMES).map((theme) => (
            <label key={theme} className="choice items-center gap-3 p-2 sm:flex-col sm:items-stretch sm:gap-2">
              <ThemePreview theme={theme} />
              <span className="flex items-center gap-2">
                <input type="radio" name="theme" checked={content.theme === theme} onChange={() => update({ theme })} />
                <span className="font-semibold">{THEME_NAMES[theme]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="field-label mb-1">Music</legend>
        {MUSIC.map(([kind, label, note]) => (
          <label key={kind} className="choice">
            <input type="radio" name="music" checked={chosen === kind} onChange={() => pick(kind)} />
            <span className="grid gap-0.5">
              <span className="font-semibold">{label}</span>
              <span className="text-sm text-[var(--admin-muted)]">{note}</span>
            </span>
          </label>
        ))}
        {chosen === "upload" && music.kind !== "upload" ? (
          <p className="field-hint pl-8">Until your MP3 is uploaded, the wish keeps its current music.</p>
        ) : null}
        {chosen === "upload" ? (
          <MusicUpload wishId={wishId} music={music} error={errors.music} onSignedOut={onSignedOut} onUploaded={(next) => update({ music: next })} />
        ) : null}
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="field-label mb-1">Scenes in the middle of the night</legend>
        <p className="field-hint">The gate, her name and the sunrise garden are always there.</p>
        {SCENES.map(([key, label, note]) => (
          <label key={key} className="choice">
            <input type="checkbox" checked={content.scenes[key]} onChange={(e) => update((c) => ({ ...c, scenes: { ...c.scenes, [key]: e.target.checked } }))} />
            <span className="grid gap-0.5">
              <span className="font-semibold">{label}</span>
              <span className="text-sm text-[var(--admin-muted)]">{note}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </Section>
  );
}
