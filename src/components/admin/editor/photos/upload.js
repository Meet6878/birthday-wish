"use client";
// One direct upload: ask our server to sign it (the session is checked there),
// then send the file straight to the provider with XHR for progress. A stall
// of 30 s without progress, a dropped connection or a refusal each end with a
// message she can act on, and the file stays in memory for Retry.

const STALL_MS = 30_000;

export class UploadError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export async function signUpload(kind, wishId) {
  let response;
  try {
    response = await fetch("/api/upload/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, wishId }),
    });
  } catch {
    throw new UploadError("network", "The connection dropped. Check it, then tap Retry.");
  }
  if (response.status === 401) throw new UploadError("signed-out", "You were signed out. Sign in again, then tap Retry.");
  if (!response.ok) throw new UploadError("sign", "The upload couldn't start. Tap Retry.");
  return response.json();
}

const friendly = (message = "") =>
  /size too large/i.test(message)
    ? "This file is too big to upload."
    : /invalid image|not allowed|format/i.test(message)
      ? "This file type can't be uploaded."
      : "The upload was refused. Tap Retry, or choose another file.";

/** Sends `blob` with the signed fields. Resolves with the provider's JSON. */
export function sendFile(signed, blob, name, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    for (const [key, value] of Object.entries(signed.fields)) form.append(key, String(value));
    form.append("file", blob, name);

    let stall = 0;
    const arm = () => {
      clearTimeout(stall);
      stall = setTimeout(() => {
        xhr.abort();
        reject(new UploadError("stalled", "The upload stalled on a slow connection. Tap Retry."));
      }, STALL_MS);
    };
    const finish = () => clearTimeout(stall);

    xhr.upload.onprogress = (event) => {
      arm();
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      finish();
      let body = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.public_id) resolve(body);
      else reject(new UploadError("rejected", friendly(body?.error?.message)));
    };
    xhr.onerror = () => {
      finish();
      reject(new UploadError("network", "The connection dropped. Check it, then tap Retry."));
    };
    signal?.addEventListener("abort", () => {
      finish();
      xhr.abort();
      reject(new UploadError("cancelled", "Cancelled."));
    });
    xhr.open("POST", signed.uploadUrl);
    arm();
    xhr.send(form);
  });
}
