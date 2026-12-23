"use client";
// One photo: tap the picture to set its focal point (arrow keys work too),
// caption and date, move up/down or drag, replace, remove.

import { useState } from "react";
import Image from "next/image";
import { LIMITS } from "@/lib/schema";
import { TextField } from "@/components/admin/editor/Field";

const BOX = 128;
const clamp01 = (v) => Math.min(1, Math.max(0, Math.round(v * 100) / 100));

function thumbSize(photo) {
  const ratio = photo.width / photo.height || 1;
  return ratio >= 1 ? { width: BOX, height: Math.round(BOX / ratio) } : { width: Math.round(BOX * ratio), height: BOX };
}

export default function PhotoItem({ photo, index, total, errors, onChange, onMove, onRemove, onReplace, dragHandle }) {
  const [confirming, setConfirming] = useState(false);
  const focal = photo.focalPoint || { x: 0.5, y: 0.5 };
  const size = thumbSize(photo);
  const n = index + 1;
  const err = (key) => errors[`photos.${index}.${key}`];

  const setFocal = (x, y) => onChange({ focalPoint: { x: clamp01(x), y: clamp01(y) } });
  const onPick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    setFocal((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };
  const onKey = (event) => {
    const step = event.shiftKey ? 0.1 : 0.05;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setFocal(focal.x + move[0], focal.y + move[1]);
  };

  return (
    <li data-reorder-item className="grid gap-3 rounded-xl border border-[var(--admin-line)] bg-white p-3" data-photo={photo.id}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="drag-handle grid h-11 w-6 flex-none place-items-center text-xl text-[var(--admin-muted)]" aria-hidden="true" {...dragHandle}>
          ⋮⋮
        </div>
        <div className="grid flex-none justify-items-center gap-1" style={{ width: BOX }}>
          <button
            type="button"
            className="photo-thumb block"
            style={size}
            onClick={onPick}
            onKeyDown={onKey}
            aria-label={`Photo ${n} focal point: ${Math.round(focal.x * 100)}% across, ${Math.round(focal.y * 100)}% down. Click the most important spot, or use the arrow keys.`}
          >
            <Image src={photo.url} alt="" fill sizes="128px" draggable={false} />
            <span className="focal-dot" style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }} />
          </button>
          <span className="text-center text-xs text-[var(--admin-muted)]">Tap the key spot</span>
        </div>
        <div className="grid min-w-0 flex-1 basis-40 gap-3">
          <TextField
            id={`photo-${photo.id}-caption`}
            label={`Caption for photo ${n}`}
            value={photo.caption}
            max={LIMITS.caption}
            error={err("caption")}
            onChange={(caption) => onChange({ caption })}
          />
          <TextField
            id={`photo-${photo.id}-date`}
            label="Date (optional)"
            type="date"
            value={photo.date}
            error={err("date")}
            onChange={(date) => onChange({ date })}
          />
        </div>
      </div>
      {errors[`photos.${index}`] ? (
        <p className="field-error" role="alert">
          {errors[`photos.${index}`]}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="icon-btn" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move photo ${n} up`}>
          ↑
        </button>
        <button type="button" className="icon-btn" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Move photo ${n} down`}>
          ↓
        </button>
        <label className="btn btn-small cursor-pointer focus-within:outline-3 focus-within:outline-[var(--admin-focus)]">
          Replace
          <input
            type="file"
            accept="image/*,.heic,.heif"
            className="sr-only"
            aria-label={`Replace photo ${n}`}
            onChange={(e) => {
              if (e.target.files?.[0]) onReplace(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        {confirming ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm">Remove photo {n}?</span>
            <button type="button" className="btn btn-small btn-danger-solid" onClick={onRemove}>
              Remove
            </button>
            <button type="button" className="btn btn-small" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-quiet btn-small text-[var(--admin-error)]" onClick={() => setConfirming(true)}>
            Remove
          </button>
        )}
      </div>
    </li>
  );
}
