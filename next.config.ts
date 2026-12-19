import type { NextConfig } from "next";

// Static App Router pages bootstrap with inline scripts. Keep third-party
// origins out, and avoid blocking the development server's hot reload.
const csp = [
  "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
  "frame-src 'none'", "form-action 'self'", "connect-src 'self'", "img-src 'self' data: blob:",
  "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
].join("; ");

const config: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
      ],
    }];
  },
};

export default config;
