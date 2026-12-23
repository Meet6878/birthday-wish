"use client";
// 4. The letter and the final message.

import { COPY } from "@/data/default-copy";
import { LIMITS } from "@/lib/schema";
import { Section, TextArea } from "@/components/admin/editor/Field";

export default function LetterSection({ content, update, errors }) {
  return (
    <Section id="letter" number={4} title="Letter and final message">
      <TextArea
        id="letterText"
        label="Your letter"
        rows={10}
        value={content.letter}
        max={LIMITS.letter}
        error={errors.letter}
        hint="Line breaks are kept. Leave it empty to skip the letter."
        onChange={(letter) => update({ letter })}
      />
      <TextArea
        id="finalMessage"
        label="Final message (in the garden)"
        rows={3}
        value={content.finalMessage}
        max={LIMITS.finalMessage}
        error={errors.finalMessage}
        placeholder={COPY[content.relationship]?.finalMessage}
        hint="Leave it empty to use the line shown."
        onChange={(finalMessage) => update({ finalMessage })}
      />
    </Section>
  );
}
