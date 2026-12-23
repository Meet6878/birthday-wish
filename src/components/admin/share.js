"use client";
// The wish link, copying it, and a WhatsApp share link. The message is plain
// and spoils nothing, like the link preview.

export function wishLink(siteUrl, slug) {
  const base = (siteUrl || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  return `${base}/w/${slug}`;
}

export const whatsappShare = (link) => `https://wa.me/?text=${encodeURIComponent(`Something is waiting for you: ${link}`)}`;

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
