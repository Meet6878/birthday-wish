// Wishes and the creator are never indexed (docs/PRD.md acceptance item 26).
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/w/", "/create"] },
  };
}
