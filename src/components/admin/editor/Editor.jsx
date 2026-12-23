"use client";
// The editor: every field of the wish in eight sections, autosaved, with the
// phone preview beside it on desktop and in a tab on phones. Saving writes
// only the working copy; "Publish" and "Update live wish" are the only ways
// her page changes.

import { useCallback, useEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { publishWish, unpublishWish, updateLiveWish } from "@/actions/wishes";
import { LIMITS } from "@/lib/schema";
import AdminHeader from "@/components/admin/AdminHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { copyText } from "@/components/admin/share";
import { useToast } from "@/components/admin/useToast";
import PreviewPane from "@/components/admin/editor/PreviewPane";
import SaveStatus from "@/components/admin/editor/SaveStatus";
import SignedOutDialog from "@/components/admin/editor/SignedOutDialog";
import { useAutosave } from "@/components/admin/editor/useAutosave";
import { useUploads } from "@/components/admin/editor/photos/useUploads";
import HerSection from "@/components/admin/editor/sections/HerSection";
import PhotosSection from "@/components/admin/editor/sections/PhotosSection";
import ReasonsSection from "@/components/admin/editor/sections/ReasonsSection";
import LetterSection from "@/components/admin/editor/sections/LetterSection";
import TextsSection from "@/components/admin/editor/sections/TextsSection";
import LookSection from "@/components/admin/editor/sections/LookSection";
import SharingSection from "@/components/admin/editor/sections/SharingSection";
import PublishSection from "@/components/admin/editor/sections/PublishSection";

const NAV = [
  ["her", "Her", /^(name|nickname|relationship|ageMode|birthDate|ageYears)/],
  ["photos", "Photos", /^photos/],
  ["reasons", "Reasons", /^reasons/],
  ["letter", "Letter", /^(letter|finalMessage)/],
  ["texts", "Texts", /^(gateLine|texts)/],
  ["look", "Look", /^(theme|music|scenes)/],
  ["sharing", "Sharing", /^(senderName|revealSender|replyWhatsApp|unlock)/],
  ["publish", "Publish", /^$/],
];
const LABEL = { draft: "Draft", scheduled: "Scheduled", live: "Live" };

/** Takes the server's trusted urls and sizes, without touching anything she typed. */
function withTrusted(content, result) {
  const trusted = new Map((result.photos || []).map((p) => [p.publicId, p]));
  let changed = false;
  const photos = content.photos.map((p) => {
    const t = trusted.get(p.publicId);
    if (!t || (t.url === p.url && t.width === p.width && t.height === p.height)) return p;
    changed = true;
    return { ...p, url: t.url, width: t.width, height: t.height };
  });
  return changed ? { ...content, photos } : content;
}

export default function Editor({ initial, siteUrl, now }) {
  const [content, setContent] = useState(initial.content);
  const [meta, setMeta] = useState({ slug: initial.slug, status: initial.status, published: initial.published, changesNotLive: initial.changesNotLive });
  const [tab, setTab] = useState("edit");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [askUnpublish, setAskUnpublish] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [toast, showToast] = useToast();
  const dirty = useRef(null);

  /** Every edit she makes goes through here (and schedules an autosave). */
  const update = useCallback((change) => {
    setContent((c) => (typeof change === "function" ? change(c) : { ...c, ...change }));
    dirty.current?.();
  }, []);

  const onUploaded = useCallback(
    ({ replaceId, photo }) =>
      update((c) =>
        replaceId
          ? { ...c, photos: c.photos.map((p) => (p.id === replaceId ? { ...p, ...photo, focalPoint: { x: 0.5, y: 0.5 } } : p)) }
          : { ...c, photos: [...c.photos, { id: nanoid(10), caption: "", date: "", focalPoint: { x: 0.5, y: 0.5 }, ...photo }].slice(0, LIMITS.photos) },
      ),
    [update],
  );
  const onSignedOut = useCallback(() => setSignedOut(true), []);
  const uploads = useUploads({ wishId: initial.id, onUploaded, onSignedOut });

  const onSaved = useCallback((result) => {
    setMeta((m) => ({ ...m, changesNotLive: Boolean(result.changesNotLive) }));
    setContent((c) => withTrusted(c, result));
  }, []);
  const autosave = useAutosave({ wishId: initial.id, content, onSaved, busy: uploads.busy });
  useEffect(() => {
    dirty.current = autosave.markDirty;
  }, [autosave.markDirty]);

  const errors = autosave.errors;
  const showSignedOut = signedOut || autosave.state === "signed-out";

  const goLive = async (action, done) => {
    setProblem("");
    setBusy(true);
    try {
      if (!(await autosave.saveNow())) {
        setProblem("Not saved yet: fix the field marked in red, or wait for the connection, then try again.");
        return;
      }
      const result = await action(initial.id);
      if (result?.error === "signed-out") return setSignedOut(true);
      if (!result?.ok) return setProblem(result?.blocking?.[0]?.message || "That didn't work. Try again.");
      setMeta((m) => ({ ...m, status: result.status, published: true, changesNotLive: false }));
      showToast(done);
    } catch {
      setProblem("That didn't work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  const publish = () => goLive(publishWish, "Published. Her link is ready.");
  const updateLive = () => goLive(updateLiveWish, "Her page now shows your latest edits.");
  const unpublish = async () => {
    setBusy(true);
    try {
      const result = await unpublishWish(initial.id);
      if (result?.error === "signed-out") return setSignedOut(true);
      if (result?.ok) {
        setMeta((m) => ({ ...m, status: "draft", published: false, changesNotLive: false }));
        showToast("Unpublished. Her link now shows “not found”.");
      }
    } catch {
      showToast("That didn't work. Try again.");
    } finally {
      setBusy(false);
      setAskUnpublish(false);
    }
  };
  const copy = async (link) => showToast((await copyText(link)) ? "Link copied" : "Couldn't copy. Select the link and copy it yourself.");

  const sectionProps = { content, update, errors, nowMs: now };
  const problemIn = (re) => Object.keys(errors).some((key) => re.test(key));

  return (
    <div className="admin-page">
      <AdminHeader back>
        <h1 className="min-w-0 truncate font-display text-lg" dir="auto">
          {content.name || "Untitled wish"}
        </h1>
        <span className={`chip chip-${meta.status}`}>{LABEL[meta.status]}</span>
        <span className="ml-auto">
          <SaveStatus state={autosave.state} />
        </span>
      </AdminHeader>
      {meta.published && meta.changesNotLive ? (
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-[var(--admin-line)] bg-[#fff1dc] px-4 py-2" role="region" aria-label="Changes not live">
          <span className="font-semibold">Changes not live yet. She still sees the earlier version.</span>
          <button type="button" className="btn btn-primary btn-small" onClick={updateLive} disabled={busy}>
            Update live wish
          </button>
        </div>
      ) : null}
      <nav className="section-nav" aria-label="Editor sections">
        {NAV.map(([id, label, re]) => (
          <a key={id} href={`#${id}`} data-problem={problemIn(re) ? "true" : "false"} onClick={() => setTab("edit")}>
            {label}
          </a>
        ))}
      </nav>
      <div className="editor-tabs flex gap-2 px-4 pt-3" role="group" aria-label="Show">
        <button type="button" className={`btn btn-small flex-1 ${tab === "edit" ? "btn-primary" : ""}`} aria-pressed={tab === "edit"} onClick={() => setTab("edit")}>
          Edit
        </button>
        <button type="button" className={`btn btn-small flex-1 ${tab === "preview" ? "btn-primary" : ""}`} aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>
          Preview
        </button>
      </div>
      <div className="editor-grid">
        <div className="editor-form" data-tab-active={tab === "edit" ? "true" : "false"}>
          <HerSection {...sectionProps} />
          <PhotosSection {...sectionProps} uploads={uploads} notice={notice} setNotice={setNotice} />
          <ReasonsSection {...sectionProps} />
          <LetterSection {...sectionProps} />
          <TextsSection {...sectionProps} />
          <LookSection {...sectionProps} wishId={initial.id} onSignedOut={onSignedOut} />
          <SharingSection {...sectionProps} />
          <PublishSection
            content={content}
            meta={meta}
            uploading={uploads.pending}
            busy={busy}
            nowMs={now}
            siteUrl={siteUrl}
            problem={problem}
            onPublish={publish}
            onUpdateLive={updateLive}
            onUnpublish={() => setAskUnpublish(true)}
            onCopy={copy}
          />
        </div>
        <aside className="editor-preview" data-tab-active={tab === "preview" ? "true" : "false"} aria-label="Phone preview">
          <PreviewPane content={content} active={tab} />
        </aside>
      </div>
      <SignedOutDialog
        open={showSignedOut}
        onSignedIn={() => {
          setSignedOut(false);
          autosave.retry();
        }}
      />
      <ConfirmDialog open={askUnpublish} title="Unpublish this wish?" confirmLabel="Unpublish" busy={busy} onConfirm={unpublish} onCancel={() => setAskUnpublish(false)}>
        <p>Her link will show “not found” until you publish again. Your edits stay here.</p>
      </ConfirmDialog>
      {toast}
    </div>
  );
}
