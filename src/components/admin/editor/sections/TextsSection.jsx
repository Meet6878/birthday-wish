"use client";
// 5. The small lines of the story. Empty means the default, shown as the
// placeholder; "Use default" clears a line. {name}, {age} and {sender} are filled in.

import { COPY, fillCopy } from "@/data/default-copy";
import { LIMITS } from "@/lib/schema";
import { resolveAge } from "@/lib/public-wish";
import { Section, TextField } from "@/components/admin/editor/Field";

const LINES = [
  ["gateLine", "Gate line (under the 11:59 clock)", (c) => c.gateLine],
  ["happyBirthday", "“Happy birthday” line (under her name)", (c) => c.happyBirthday],
  ["candlePrompt", "Candle prompt", (c) => c.candlePrompt],
  ["flowersLine", "Flowers line (in the garden)", (c, age) => (age ? c.flowersWithAge : c.flowersNoAge)],
  ["letterGreeting", "Letter greeting", (c) => c.letterGreeting],
  ["replyText", "WhatsApp reply text (her message to you)", (c) => c.replyText],
];

export default function TextsSection({ content, update, errors, nowMs }) {
  const copy = COPY[content.relationship] || COPY.crush;
  const age = resolveAge(content, nowMs);
  const vars = { name: content.nickname?.trim() || content.name?.trim() || "her name", age: age ?? "", sender: content.senderName?.trim() || "you" };
  const value = (key) => (key === "gateLine" ? content.gateLine : content.texts[key]);
  const set = (key, text) => update((c) => (key === "gateLine" ? { ...c, gateLine: text } : { ...c, texts: { ...c.texts, [key]: text } }));
  const errorFor = (key) => (key === "gateLine" ? errors.gateLine : errors[`texts.${key}`]);

  return (
    <Section id="texts" number={5} title="Texts" intro="Leave any line empty to use the default shown in grey. You can write {name}, {age} or {sender}.">
      {LINES.map(([key, label, pick]) => (
        <TextField
          key={key}
          id={`text-${key}`}
          label={label}
          value={value(key)}
          max={LIMITS[key]}
          error={errorFor(key)}
          placeholder={fillCopy(pick(copy, age), vars)}
          onChange={(text) => set(key, text)}
          action={
            <button type="button" className="btn btn-quiet btn-small" disabled={!value(key)} onClick={() => set(key, "")} aria-label={`Use the default ${label.split(" (")[0].toLowerCase()}`}>
              Use default
            </button>
          }
        />
      ))}
    </Section>
  );
}
