import type { NextConfig } from "next";

/** The Content Security Policy is set in src/proxy.ts, because it changes with every response. */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@prisma/adapter-pg", "pg", "typescript"],
  // The review moved into the case page. Saved links still work.
  async redirects() {
    return [
      { source: "/cases/:id/review", destination: "/cases/:id", permanent: true },
      { source: "/demo/review", destination: "/demo", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Rename a file here when it changes, or browsers keep the old one for a day.
      { source: "/raccoon/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
