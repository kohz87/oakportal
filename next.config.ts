import type { NextConfig } from "next";

const isPublic = process.env.APP_SURFACE === "public";
const isDev = process.env.NODE_ENV !== "production";

// Policy text lives in docs/CONTRACTS.md (Security headers). Scripts stay 'unsafe-inline' because Next's inline bootstrap
// scripts would need a per-request nonce, which forces every page to render dynamically. No 'unsafe-eval' in production.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Referrer-Policy", value: isPublic ? "no-referrer" : "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(process.env.COOKIE_SECURE === "true"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

// The public process builds into its own folder so dev and dev:public never share one.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  distDir: isPublic ? ".next-public" : ".next",
  // The build machine is short of disk; OAK_NO_BUILD_CACHE=1 turns off webpack's on-disk cache for a build.
  ...(process.env.OAK_NO_BUILD_CACHE === "1"
    ? {
        webpack: (config: { cache?: unknown }) => {
          config.cache = false;
          return config;
        },
      }
    : {}),
  experimental: {
    // Uploads (BizFile, proof files, vault files up to 25 MB) arrive through server actions; the default limit is 1 MB.
    // 30 MB leaves room for the form fields around a 25 MB file.
    serverActions: { bodySizeLimit: "30mb" },
    // Middleware buffers a copy of every request body up to this size, and truncates anything larger (default 10 MB).
    // The staff process needs 30 MB so a 25 MB upload reaches its server action whole. The public process keeps the
    // default: its one upload route is excluded from the middleware matcher and caps its own body.
    ...(isPublic ? {} : { middlewareClientMaxBodySize: "30mb" }),
  },
};

export default nextConfig;
