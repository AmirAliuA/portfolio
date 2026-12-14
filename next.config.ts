import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https:`,
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https: ${isDev ? "ws: wss:" : ""}`,
  "font-src 'self' data: https:",
  "frame-src 'self' https:",
].join("; ");

const nextConfig: NextConfig = {
  // Stop `next dev` from writing AGENTS.md and its upgrade reminders into the repo.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  reactCompiler: !isDev,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 82],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async redirects() {
    return [
      // The section used to live at /writeups, then briefly at /ctf.
      { source: "/writeups", destination: "/ctf-writeups", permanent: true },
      { source: "/writeups/:path*", destination: "/ctf-writeups/:path*", permanent: true },
      { source: "/ctf", destination: "/ctf-writeups", permanent: true },
      { source: "/ctf/:path*", destination: "/ctf-writeups/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-site" },
        ],
      },
    ];
  },
};

export default nextConfig;