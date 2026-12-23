"use client";
// One wish on the dashboard: first photo, name, status, last edit, actions.

import Link from "next/link";
import { formatUnlock } from "@/lib/unlock-time";
import RelativeTime from "@/components/admin/RelativeTime";
import { copyText, whatsappShare, wishLink } from "@/components/admin/share";

const LABEL = { draft: "Draft", scheduled: "Scheduled", live: "Live" };

export default function WishCard({ wish, siteUrl, busy, onToast, onDuplicate, onUnpublish, onDelete }) {
  const link = wishLink(siteUrl, wish.slug);
  const shared = wish.status !== "draft";
  const name = wish.name || "Untitled wish";
  const copy = async () => onToast((await copyText(link)) ? "Link copied" : "Couldn't copy. Select the link and copy it yourself.");

  return (
    <li className="card grid gap-3" data-wish={wish.slug}>
      <div className="flex gap-3">
        <div className="h-20 w-20 flex-none overflow-hidden rounded-lg bg-[#e9dfcf]">
          {wish.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small thumbnail of her own photo; next/image adds nothing here
            <img
              src={wish.photo.url}
              alt=""
              className="h-full w-full object-cover"
              style={{ objectPosition: `${(wish.photo.focalPoint?.x ?? 0.5) * 100}% ${(wish.photo.focalPoint?.y ?? 0.5) * 100}%` }}
            />
          ) : null}
        </div>
        <div className="grid min-w-0 content-start gap-1">
          <h2 className="truncate text-xl" dir="auto">
            {name}
          </h2>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`chip chip-${wish.status}`}>{LABEL[wish.status]}</span>
            {wish.status === "scheduled" ? <span>opens {formatUnlock(wish.unlockAt, wish.unlockTimeZone)}</span> : null}
          </p>
          {wish.changesNotLive ? <p className="text-sm font-semibold text-[var(--admin-warn)]">Changes not live yet</p> : null}
          <p className="text-sm text-[var(--admin-muted)]">
            Edited <RelativeTime iso={wish.editedAt} />
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/wishes/${wish.id}`} className="btn btn-primary btn-small" aria-label={`Edit ${name}`}>
          Edit
        </Link>
        <a href={`/w/${wish.slug}`} target="_blank" rel="noopener" className="btn btn-small" aria-label={`Preview ${name} in a new tab`}>
          Preview
        </a>
        {shared ? (
          <>
            <button type="button" className="btn btn-small" onClick={copy}>
              Copy link
            </button>
            <a href={whatsappShare(link)} target="_blank" rel="noopener" className="btn btn-small">
              WhatsApp
            </a>
          </>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1 border-t border-[var(--admin-line)] pt-2">
        <button type="button" className="btn btn-quiet btn-small" onClick={onDuplicate} disabled={busy}>
          Duplicate
        </button>
        {shared ? (
          <button type="button" className="btn btn-quiet btn-small" onClick={onUnpublish} disabled={busy}>
            Unpublish
          </button>
        ) : null}
        <button type="button" className="btn btn-quiet btn-small text-[var(--admin-error)]" onClick={onDelete} disabled={busy}>
          Delete
        </button>
      </div>
    </li>
  );
}
