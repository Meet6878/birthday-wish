// The public address of the site, for share links and link previews (the
// og:image URL must be absolute and https for WhatsApp). In order:
// 1. NEXT_PUBLIC_SITE_URL, unless it is missing, or still a localhost address
//    on Vercel (a value copied from .env.local by mistake);
// 2. on Vercel, https:// + VERCEL_PROJECT_PRODUCTION_URL, which Vercel always
//    sets (build and runtime, previews too) to the production domain;
// 3. otherwise "" (local: callers use the browser's own address).
// Server code only reads it; NEXT_PUBLIC_SITE_URL is inlined at build time.

const LOCAL = /^(https?:\/\/)?(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

function clean(value) {
  const trimmed = (value || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `${LOCAL.test(trimmed) ? "http" : "https"}://${trimmed}`;
}

export function publicSiteUrl(env = process.env) {
  const configured = clean(env.NEXT_PUBLIC_SITE_URL);
  const onVercel = Boolean(env.VERCEL);
  if (configured && !(onVercel && LOCAL.test(configured))) return configured;
  const production = clean(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (onVercel && production) return production.replace(/^http:\/\//i, "https://");
  return configured;
}
