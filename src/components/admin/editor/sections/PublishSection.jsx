"use client";
// 8. Publish: what is missing, then the link, copy and WhatsApp share. On a
// live wish, edits wait here until "Update live wish".

import { publishChecklist } from "@/lib/wish-content";
import { Section } from "@/components/admin/editor/Field";
import { whatsappShare, wishLink } from "@/components/admin/share";

export default function PublishSection({ content, meta, uploading, busy, nowMs, siteUrl, problem, onPublish, onUpdateLive, onUnpublish, onCopy }) {
  const { blocking, notes, ready } = publishChecklist(content, { uploading, nowMs });
  const link = wishLink(siteUrl, meta.slug);

  return (
    <Section id="publish" number={8} title="Publish">
      {blocking.length ? (
        <div className="grid gap-2">
          <p className="field-label">Before you publish</p>
          <ul className="grid gap-1" data-checklist="blocking">
            {blocking.map((item) => (
              <li key={item.message} className="flex flex-wrap items-center gap-2">
                <span className="field-error">✕ {item.message}</span>
                <a className="underline" href={`#${item.section}`}>
                  Fix
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="font-semibold text-[var(--admin-ok)]">✓ Everything she needs is here.</p>
      )}
      {notes.length ? (
        <ul className="grid gap-1 text-[var(--admin-muted)]" data-checklist="notes">
          {notes.map((item) => (
            <li key={item.message}>• {item.message}</li>
          ))}
        </ul>
      ) : null}
      {problem ? (
        <p className="field-error" role="alert">
          {problem}
        </p>
      ) : null}

      {!meta.published ? (
        <button type="button" className="btn btn-primary justify-self-start" disabled={!ready || busy} onClick={onPublish}>
          {busy ? "Publishing…" : "Publish"}
        </button>
      ) : meta.changesNotLive ? (
        <div className="grid gap-2">
          <p className="font-semibold text-[var(--admin-warn)]">Your edits are saved, but she still sees the earlier version.</p>
          <button type="button" className="btn btn-primary justify-self-start" disabled={!ready || busy} onClick={onUpdateLive}>
            {busy ? "Updating…" : "Update live wish"}
          </button>
        </div>
      ) : (
        <p className="font-semibold text-[var(--admin-ok)]">{meta.status === "scheduled" ? "Published. It opens at the unlock time." : "Live and up to date."}</p>
      )}

      {meta.published ? (
        <div className="grid gap-2">
          <label className="field-label" htmlFor="wish-link">
            Her link
          </label>
          <input id="wish-link" className="input font-mono text-sm" readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-small" onClick={() => onCopy(link)}>
              Copy link
            </button>
            <a className="btn btn-small" href={whatsappShare(link)} target="_blank" rel="noopener">
              Share on WhatsApp
            </a>
            <a className="btn btn-small" href={`/w/${meta.slug}`} target="_blank" rel="noopener">
              Open
            </a>
            <button type="button" className="btn btn-quiet btn-small text-[var(--admin-error)]" onClick={onUnpublish} disabled={busy}>
              Unpublish
            </button>
          </div>
        </div>
      ) : null}
    </Section>
  );
}
