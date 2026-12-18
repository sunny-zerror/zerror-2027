/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      // One hostname: zerrorstudios.com (no www) → https://www.zerrorstudios.com, path kept (308)
      {
        source: "/:path*",
        has: [{ type: "host", value: "zerrorstudios.com" }],
        destination: "https://www.zerrorstudios.com/:path*",
        permanent: true,
      },
      // The old Book a call page lives on as the contact page's "Schedule a call"
      { source: "/book-a-call", destination: "/contact?type=call", permanent: true },
      // Point Of is off the site (we don't have the rights to show it): its old case study → the work (301)
      { source: "/work/point-of", destination: "/work", statusCode: 301 },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Every *.vercel.app address (previews and the production alias) stays out of search, so
      // Google never indexes a second copy of the site; www.zerrorstudios.com isn't touched
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?<host>.*\\.vercel\\.app)" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
