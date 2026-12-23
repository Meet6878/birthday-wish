/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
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
