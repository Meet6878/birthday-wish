import "server-only";
// Which environment variables the admin side still needs (names only, never
// values). /w/demo needs none of them. With MEDIA_FAKE_DIR (test server only)
// Cloudinary is replaced by a local stand-in, so its names are not required.

const REQUIRED = ["MONGODB_URI", "SESSION_SECRET", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];

export const fakeMedia = () => Boolean(process.env.MEDIA_FAKE_DIR);

export function missingEnv() {
  const missing = REQUIRED.filter((name) => !(process.env[name] || "").trim() && !(fakeMedia() && name.startsWith("CLOUDINARY_")));
  const secret = (process.env.SESSION_SECRET || "").trim();
  if (secret && secret.length < 32) missing.push("SESSION_SECRET (at least 32 characters)");
  return missing;
}

export const sessionSecret = () => {
  const secret = (process.env.SESSION_SECRET || "").trim();
  return secret.length >= 32 ? secret : "";
};

/** The public address for share links: NEXT_PUBLIC_SITE_URL, else the request's own host. */
export function siteUrl(requestHost) {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  return requestHost ? `${requestHost.startsWith("localhost") || requestHost.startsWith("127.") ? "http" : "https"}://${requestHost}` : "";
}
