"use client";
// 2. Photos: 1 to 15. Add several at once (or drop them here), watch each
// upload, retry, reorder, caption, date, focal point, replace, remove.

import { useState } from "react";
import { LIMITS } from "@/lib/schema";
import { Section } from "@/components/admin/editor/Field";
import PhotoItem from "@/components/admin/editor/photos/PhotoItem";
import { moveItem, useDragReorder } from "@/components/admin/editor/useDragReorder";

function UploadRow({ item, onRetry, onRemove }) {
  const failed = item.status === "failed";
  const label = { waiting: "Waiting…", preparing: "Shrinking…", uploading: `Uploading ${Math.round(item.progress * 100)}%` }[item.status];
  return (
    <li className="grid gap-2 rounded-xl border border-dashed border-[var(--admin-line)] bg-white p-3" data-upload={item.status}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-semibold" dir="auto">
          {item.replaceId ? `Replacing with ${item.name}` : item.name}
        </span>
        {failed ? null : <span className="text-sm text-[var(--admin-muted)]">{label}</span>}
      </div>
      {failed ? (
        <>
          <p className="field-error" role="alert">
            {item.error}
          </p>
          <div className="flex gap-2">
            {item.fatal ? null : (
              <button type="button" className="btn btn-small" onClick={onRetry}>
                Retry
              </button>
            )}
            <button type="button" className="btn btn-quiet btn-small" onClick={onRemove}>
              {item.fatal ? "OK" : "Cancel"}
            </button>
          </div>
        </>
      ) : (
        <div className="progress" role="progressbar" aria-label={`Upload of ${item.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.progress * 100)}>
          <span style={{ width: `${Math.max(4, item.progress * 100)}%` }} />
        </div>
      )}
    </li>
  );
}

export default function PhotosSection({ content, update, errors, uploads, notice, setNotice }) {
  const [over, setOver] = useState(false);
  const photos = content.photos;
  const room = LIMITS.photos - photos.length - uploads.items.filter((i) => !i.replaceId && i.status !== "failed").length;

  const setPhotos = (fn) => update((c) => ({ ...c, photos: fn(c.photos) }));
  const move = (from, to) => setPhotos((list) => moveItem(list, from, to));
  const dragHandle = useDragReorder(move);

  const addFiles = (fileList) => {
    const files = [...fileList];
    if (!files.length) return;
    const taken = files.slice(0, Math.max(0, room));
    setNotice(files.length > taken.length ? `Only ${LIMITS.photos} photos fit. ${files.length - taken.length} were left out.` : "");
    uploads.add(taken);
  };

  return (
    <Section id="photos" number={2} title="Photos" intro="1 to 15 photos. They hang on a string of lights in this order.">
      <div
        className="grid gap-2 rounded-xl border-2 border-dashed p-4 text-center"
        style={{ borderColor: over ? "var(--admin-ink)" : "var(--admin-line)" }}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <label className={`btn btn-primary justify-self-center ${room <= 0 ? "pointer-events-none opacity-55" : "cursor-pointer"}`}>
          Add photos
          <input
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            className="sr-only"
            disabled={room <= 0}
            aria-describedby="photos-help"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <p id="photos-help" className="field-hint">
          {photos.length} of {LIMITS.photos}. Choose several at once, or drop them here. iPhone photos (HEIC) work.
        </p>
      </div>
      {notice ? (
        <p className="field-error" role="alert">
          {notice}
        </p>
      ) : null}
      {errors.photos ? (
        <p className="field-error" role="alert">
          {errors.photos}
        </p>
      ) : null}
      {photos.length ? (
        <ol className="grid gap-3" aria-label="Photos in order">
          {photos.map((photo, index) => (
            <PhotoItem
              key={photo.id}
              photo={photo}
              index={index}
              total={photos.length}
              errors={errors}
              dragHandle={dragHandle(index)}
              onChange={(change) => setPhotos((list) => list.map((p) => (p.id === photo.id ? { ...p, ...change } : p)))}
              onMove={(dir) => move(index, index + dir)}
              onRemove={() => setPhotos((list) => list.filter((p) => p.id !== photo.id))}
              onReplace={(file) => uploads.add([file], { replaceId: photo.id })}
            />
          ))}
        </ol>
      ) : null}
      {uploads.items.length ? (
        <ul className="grid gap-3" aria-label="Uploads">
          {uploads.items.map((item) => (
            <UploadRow key={item.key} item={item} onRetry={() => uploads.retry(item.key)} onRemove={() => uploads.remove(item.key)} />
          ))}
        </ul>
      ) : null}
    </Section>
  );
}
