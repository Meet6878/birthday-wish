// Crawlers may fetch wish pages (link previews need it, and a search engine
// must see a page to read its noindex), but every wish page says noindex in
// its <head> and in an X-Robots-Tag header (next.config.mjs), so wishes are
// never indexed (docs/PRD.md acceptance item 26). The admin is off limits.
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin"] },
  };
}
