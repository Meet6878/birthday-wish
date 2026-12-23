"use client";
// One short message at the bottom of the screen ("Link copied"), announced politely.

import { useCallback, useEffect, useRef, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const show = useCallback((text) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const toast = (
    <div aria-live="polite" role="status">
      {message ? <p className="toast">{message}</p> : null}
    </div>
  );
  return [toast, show];
}
