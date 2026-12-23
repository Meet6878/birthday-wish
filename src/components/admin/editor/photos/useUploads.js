"use client";
// The photo upload queue: several files at once, three uploading at a time,
// progress, a message per file, and Retry that reuses the shrunk file. A
// finished upload is handed to the editor, which adds it to the wish (and
// autosave confirms it with the server).

import { useCallback, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { PrepareError, preparePhoto } from "@/components/admin/editor/photos/prepare-image";
import { sendFile, signUpload } from "@/components/admin/editor/photos/upload";

const PARALLEL = 3;

export function useUploads({ wishId, onUploaded, onSignedOut }) {
  const [items, setItems] = useState([]);
  const files = useRef(new Map());
  const slots = useRef(PARALLEL);
  const waiting = useRef([]);

  const patch = useCallback((key, change) => setItems((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item))), []);
  const drop = useCallback((key) => {
    files.current.delete(key);
    setItems((list) => list.filter((item) => item.key !== key));
  }, []);

  const acquire = () => (slots.current > 0 ? ((slots.current -= 1), Promise.resolve()) : new Promise((resolve) => waiting.current.push(resolve)));
  const release = () => {
    const next = waiting.current.shift();
    if (next) next();
    else slots.current += 1;
  };

  const run = useCallback(
    async (key) => {
      const entry = files.current.get(key);
      if (!entry) return;
      patch(key, { status: "waiting", error: "", progress: 0 });
      await acquire();
      try {
        if (!files.current.has(key)) return;
        if (!entry.blob) {
          patch(key, { status: "preparing" });
          Object.assign(entry, await preparePhoto(entry.file));
        }
        patch(key, { status: "uploading", progress: 0 });
        const signed = await signUpload("photo", wishId);
        const result = await sendFile(signed, entry.blob, entry.name, { onProgress: (progress) => patch(key, { progress }) });
        if (!files.current.has(key)) return;
        const url = result.format === "heic" ? result.secure_url.replace(/\.heic$/i, ".jpg") : result.secure_url;
        onUploaded({ replaceId: entry.replaceId, photo: { publicId: result.public_id, url, width: result.width, height: result.height } });
        drop(key);
      } catch (error) {
        const fatal = error instanceof PrepareError;
        patch(key, { status: "failed", fatal, error: error.message || "The upload failed. Tap Retry." });
        if (error.code === "signed-out") onSignedOut?.();
      } finally {
        release();
      }
    },
    [wishId, onUploaded, onSignedOut, patch, drop],
  );

  /** Adds files to the queue. `replaceId`: the photo this one replaces. */
  const add = useCallback(
    (list, { replaceId = null } = {}) => {
      for (const file of list) {
        const key = nanoid(8);
        files.current.set(key, { file, replaceId });
        setItems((current) => [...current, { key, name: file.name, replaceId, status: "waiting", progress: 0, error: "" }]);
        run(key);
      }
    },
    [run],
  );

  const busy = items.some((item) => item.status !== "failed");
  return { items, add, retry: run, remove: drop, busy, pending: items.filter((item) => item.status !== "failed").length };
}
