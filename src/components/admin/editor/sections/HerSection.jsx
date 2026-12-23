"use client";
// 1. Her: name, nickname, relationship and how her age is shown.

import { LIMITS } from "@/lib/schema";
import { resolveAge } from "@/lib/public-wish";
import { Section, TextField } from "@/components/admin/editor/Field";

const RELATIONSHIPS = [
  ["crush", "Crush", "Light and warm, no pressure. Never says “love”."],
  ["girlfriend", "Girlfriend", "Openly romantic."],
  ["friend", "Friend", "Funny and fond."],
];
const AGE_MODES = [
  ["birthDate", "From her birth date", "Counted for the day she opens it."],
  ["typed", "Type her age", "When you don't know the year: the age she is turning."],
  ["hidden", "Hide her age", "The garden grows 24 flowers and shows no number."],
];

function Choices({ name, legend, options, value, onChange, children }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="field-label mb-1">{legend}</legend>
      {options.map(([key, label, note]) => (
        <label key={key} className="choice">
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} />
          <span className="grid gap-0.5">
            <span className="font-semibold">{label}</span>
            <span className="text-sm text-[var(--admin-muted)]">{note}</span>
          </span>
        </label>
      ))}
      {children}
    </fieldset>
  );
}

export default function HerSection({ content, update, errors, nowMs }) {
  const set = (key) => (value) => update({ [key]: value });
  const age = resolveAge(content, nowMs);
  const ageNote =
    content.ageMode === "hidden"
      ? "No number is shown."
      : age
        ? `She turns ${age}: the garden grows ${age} flowers.`
        : content.ageMode === "typed" && content.ageYears > 60
          ? "Over 60: the garden grows 24 flowers and shows no number."
          : "Add the age above to grow one flower for each year.";

  return (
    <Section id="her" number={1} title="Her" intro="Her name is written in stars at midnight.">
      <TextField id="name" label="Her name" value={content.name} max={LIMITS.name} error={errors.name} onChange={set("name")} hint="Any language. Needed to publish." autoComplete="off" />
      <TextField
        id="nickname"
        label="Nickname (optional)"
        value={content.nickname}
        max={LIMITS.nickname}
        error={errors.nickname}
        onChange={set("nickname")}
        hint="Used in the letter greeting and the candle line."
        autoComplete="off"
      />
      <Choices name="relationship" legend="She is your…" options={RELATIONSHIPS} value={content.relationship} onChange={set("relationship")} />
      <Choices name="ageMode" legend="Her age" options={AGE_MODES} value={content.ageMode} onChange={set("ageMode")}>
        {content.ageMode === "birthDate" ? (
          <TextField id="birthDate" label="Birth date" type="date" value={content.birthDate} error={errors.birthDate} onChange={set("birthDate")} max={undefined} />
        ) : null}
        {content.ageMode === "typed" ? (
          <TextField
            id="ageYears"
            label="Age she is turning"
            type="number"
            inputMode="numeric"
            min={1}
            max={undefined}
            value={content.ageYears ?? ""}
            error={errors.ageYears}
            onChange={(v) => update({ ageYears: v === "" ? null : Number.isInteger(Number(v)) ? Number(v) : Number.NaN })}
          />
        ) : null}
        <p className="field-hint" aria-live="polite">
          {ageNote}
        </p>
      </Choices>
    </Section>
  );
}
