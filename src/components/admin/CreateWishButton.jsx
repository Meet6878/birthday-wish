"use client";
// "Start from sample" and "New wish" are plain forms posting to a Server
// Action, so they work even before the page's scripts have loaded (a slow
// phone). The action checks the session and opens the editor.

import { useFormStatus } from "react-dom";
import { startWish } from "@/actions/wishes";

function Submit({ className, children }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? "Opening…" : children}
    </button>
  );
}

export default function CreateWishButton({ sample = false, className = "btn", children }) {
  return (
    <form action={startWish}>
      {sample ? <input type="hidden" name="sample" value="1" /> : null}
      <Submit className={className}>{children}</Submit>
    </form>
  );
}
