// Small display formatters shared by the scenes. Pure.

const PHOTO_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-01-18" → "18 January 2026"; empty for a missing or invalid date. */
export function formatPhotoDate(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || "")) return "";
  const t = Date.parse(`${ymd}T00:00:00Z`);
  return Number.isFinite(t) ? PHOTO_DATE.format(t) : "";
}
