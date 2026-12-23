"use client";
// The session ended while she was editing: every edit is still on this page.
// Signing in again here saves them, without leaving the editor.

import { useEffect, useRef } from "react";
import LoginForm from "@/components/admin/LoginForm";

export default function SignedOutDialog({ open, onSignedIn }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="admin-dialog" aria-labelledby="signed-out-title" onCancel={(e) => e.preventDefault()}>
      <div className="grid gap-4">
        <h2 id="signed-out-title" className="text-2xl">
          Please sign in again
        </h2>
        <p>Your session ended. Everything you typed is still here and will be saved as soon as you sign in.</p>
        {open ? <LoginForm compact stay onSignedIn={onSignedIn} /> : null}
      </div>
    </dialog>
  );
}
