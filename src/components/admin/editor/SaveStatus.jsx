"use client";
// Saved / saving / not saved, always in words (not only colour), announced politely.

// [short, rest]: phones show the short words; the rest stays for screen readers.
const TEXT = {
  saved: ["Saved", ""],
  saving: ["Saving…", ""],
  unsaved: ["Not saved yet", ""],
  invalid: ["Not saved", ": fix the marked field"],
  offline: ["Not saved", ": offline, retrying"],
  error: ["Not saved", ": retrying"],
  "signed-out": ["Not saved", ": sign in again"],
};

export default function SaveStatus({ state }) {
  const [short, rest] = TEXT[state] ?? [state, ""];
  return (
    <p className="save-status" data-state={state} role="status" aria-live="polite" data-save-state={state}>
      {short}
      {rest ? <span className="max-sm:sr-only">{rest}</span> : null}
    </p>
  );
}
