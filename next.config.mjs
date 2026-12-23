// Security headers for every page. The mic stays allowed for this site (the
// candle); framing is same-origin only, so the admin's live preview iframe
// works and nobody else can frame a wish. No full CSP: Next's inline scripts
// would need a per-request nonce, which turns off the prerendered shells.
// No Cross-Origin-Opener-Policy: without its partner COEP (which would block
// photos) Safari warns about it on every navigation, for little gain here.
const SECURITY = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];
// Wishes and the admin stay out of search results, even for crawlers that do
// not read the page's own noindex tag. robots.txt lets crawlers in, so link
// previews work and search engines can see the noindex.
const NOINDEX = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers() {
    return [
      { source: "/:path*", headers: SECURITY },
      { source: "/w/:path*", headers: NOINDEX },
      { source: "/admin", headers: NOINDEX },
      { source: "/admin/:path*", headers: NOINDEX },
    ];
  },
  images: {
    // Uploads are at most 2560 px on the long side (shrunk in the browser), so
    // never make bigger copies. Uploaded and demo photos never change at the
    // same address, so optimised copies can be kept for 31 days (fewer
    // optimisations on Vercel's quota).
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560],
    minimumCacheTTL: 2678400,
    // Demo photos and, only when the test server runs, the fake upload service.
    localPatterns: [
      { pathname: "/demo/**", search: "" },
      { pathname: "/api/fake-media/file/**", search: "" },
    ],
    // Photos uploaded to our own Cloudinary cloud only.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: `/${process.env.CLOUDINARY_CLOUD_NAME || "not-configured"}/image/upload/**`,
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
