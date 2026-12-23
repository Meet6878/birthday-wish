"use client";
// A real modal <dialog> for anything that cannot be undone. Esc or "Keep" cancels.

import { useEffect, useRef } from "react";

export default function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = "Keep it", danger = false, busy = false, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="admin-dialog" onCancel={(event) => (event.preventDefault(), onCancel())} aria-labelledby="confirm-title">
      <div className="grid gap-4">
        <h2 id="confirm-title" className="text-2xl">
          {title}
        </h2>
        <div className="grid gap-2">{children}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn" onClick={onCancel} autoFocus>
            {cancelLabel}
          </button>
          <button type="button" className={danger ? "btn btn-danger-solid" : "btn btn-primary"} onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
