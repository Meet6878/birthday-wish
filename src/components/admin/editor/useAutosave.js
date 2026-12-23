"use client";
// Autosave: 800 ms after the last edit the whole working copy goes to
// saveWish. Saving never touches the live copy. It checks the same zod schema
// first (a problem shows beside its field and nothing is sent), retries with
// backoff when the connection fails, and on "signed-out" keeps every edit and
// waits for her to sign in again.

import { useCallback, useEffect, useRef, useState } from "react";
import { saveWish } from "@/actions/wishes";
import { contentSchema, fieldErrors } from "@/lib/schema";

const DEBOUNCE_MS = 800;

export function useAutosave({ wishId, content, onSaved, busy = false }) {
  const [state, setState] = useState("saved");
  const [errors, setErrors] = useState({});
  const contentRef = useRef(content);
  const rev = useRef(0);
  const savedRev = useRef(0);
  const inFlight = useRef(null);
  const timer = useRef(0);
  const failures = useRef(0);
  const flushRef = useRef(null);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  const schedule = useCallback((delay = DEBOUNCE_MS) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), delay);
  }, []);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (inFlight.current) return inFlight.current;
    if (savedRev.current === rev.current) return true;
    const check = contentSchema.safeParse(contentRef.current);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      setState("invalid");
      return false;
    }
    const sending = rev.current;
    setState("saving");
    const run = (async () => {
      let result;
      try {
        result = await saveWish(wishId, contentRef.current);
      } catch {
        failures.current += 1;
        setState(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error");
        schedule(Math.min(30_000, 2000 * 2 ** (failures.current - 1)));
        return false;
      }
      if (result?.error === "signed-out") {
        setState("signed-out");
        return false;
      }
      if (result?.error === "invalid") {
        setErrors(result.fieldErrors || {});
        setState("invalid");
        return false;
      }
      if (!result?.ok) {
        setState("error");
        schedule(5000);
        return false;
      }
      failures.current = 0;
      setErrors({});
      savedRev.current = Math.max(savedRev.current, sending);
      onSaved?.(result);
      if (rev.current !== sending) {
        setState("unsaved");
        schedule(300);
        return false;
      }
      setState("saved");
      return true;
    })();
    inFlight.current = run;
    const done = await run;
    inFlight.current = null;
    return done;
  }, [wishId, onSaved, schedule]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  /** Call after every edit made by her. */
  const markDirty = useCallback(() => {
    rev.current += 1;
    setState((s) => (s === "signed-out" ? s : "unsaved"));
    schedule();
  }, [schedule]);

  /** Save now and wait (before publishing). True when everything is saved. */
  const saveNow = useCallback(async () => {
    if (inFlight.current) await inFlight.current;
    return flush();
  }, [flush]);

  // Back online: try straight away. Leaving with unsaved edits: ask first.
  useEffect(() => {
    const online = () => (rev.current !== savedRev.current ? flushRef.current() : null);
    const leaving = (event) => {
      if (rev.current !== savedRev.current || busy) event.preventDefault();
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", leaving);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", leaving);
    };
  }, [busy]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { state, errors, markDirty, saveNow, retry: flush };
}
