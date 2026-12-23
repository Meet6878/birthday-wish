// Unlock time: the admin types a local date and time in a chosen IANA zone; we
// store UTC. Pure (no secrets, no DOM), shared by the editor and the server.

export const DEFAULT_ZONE = "Asia/Kolkata";
const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export function isValidZone(zone) {
  if (typeof zone !== "string" || !zone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function partsIn(ms, zone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour"), mi: get("minute"), s: get("second") };
}

/** Minutes the zone is ahead of UTC at this instant. */
function offsetAt(ms, zone) {
  const p = partsIn(ms, zone);
  return (Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / 60000;
}

/** "2026-12-24T00:00" in zone → ISO string in UTC, or null when invalid. */
export function zonedToUtc(local, zone = DEFAULT_ZONE) {
  const match = LOCAL_RE.exec(local || "");
  if (!match || !isValidZone(zone)) return null;
  const [y, mo, d, h, mi] = match.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ms = guess - offsetAt(guess, zone) * 60000;
  // Around a daylight-saving change the offset at the result can differ: one more pass.
  ms = guess - offsetAt(ms, zone) * 60000;
  return new Date(ms).toISOString();
}

/** ISO string → "YYYY-MM-DDTHH:mm" as a clock in that zone reads it ("" when empty). */
export function utcToZoned(iso, zone = DEFAULT_ZONE) {
  const ms = Date.parse(iso || "");
  if (!Number.isFinite(ms)) return "";
  const p = partsIn(ms, isValidZone(zone) ? zone : DEFAULT_ZONE);
  const pad = (n) => String(n).padStart(2, "0");
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "Wed 23 Dec 2026, 00:00" for a summary line. Built from numbers, so the
 * server and every browser write the same text: Safari's Intl says
 * "… 2026 at 00:00", which broke hydration on the dashboard and editor.
 */
export function formatUnlock(iso, zone = DEFAULT_ZONE) {
  const ms = Date.parse(iso || "");
  if (!Number.isFinite(ms)) return "";
  const p = partsIn(ms, isValidZone(zone) ? zone : DEFAULT_ZONE);
  const weekday = WEEKDAYS[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];
  const pad = (n) => String(n).padStart(2, "0");
  return `${weekday} ${p.d} ${MONTHS[p.mo - 1]} ${p.y}, ${pad(p.h)}:${pad(p.mi)}`;
}
