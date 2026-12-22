// Splits user or copy text into word spans for word-by-word ink reveals. Words
// only, never characters, so Devanagari and other joined scripts stay intact.
// Plain React text, no HTML.

export default function Words({ text, mark }) {
  return text.split(/(\s+)/).map((part, i) =>
    /^\s*$/.test(part) ? (
      part
    ) : (
      <span key={i} data-word={mark} className="inline-block">
        {part}
      </span>
    ),
  );
}
