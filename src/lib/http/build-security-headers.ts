import { secureFromEnv } from "./secure-from-env";

export type HeaderEntry = { key: string; value: string };

// Policy text lives in docs/CONTRACTS.md (Security headers). Scripts stay 'unsafe-inline' because Next's inline bootstrap
// scripts would need a per-request nonce, which forces every page to render dynamically. No 'unsafe-eval' in production.
// The staff surface adds 'wasm-unsafe-eval' (WebAssembly only, not eval) for the Word editor's text shaper.
// The headers are fixed when the app is built (next.config.ts reads them once), so the environment values read here
// (APP_SURFACE, COOKIE_SECURE, APP_URL) must be present at build time: see docs/DEPLOY.md. No imports beyond ./secure-from-env.
export function buildSecurityHeaders(env: Record<string, string | undefined>, isDev: boolean): HeaderEntry[] {
  const isPublic = env.APP_SURFACE === "public";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isPublic ? "" : " 'wasm-unsafe-eval'"}${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Referrer-Policy", value: isPublic ? "no-referrer" : "same-origin" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
    // Public pages and files are never read by another site; the staff surface serves its own files to its own pages too.
    ...(isPublic ? [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }] : []),
    // Same rule as the Secure flag on cookies (COOKIE_SECURE, or an https APP_URL). Browsers ignore COOP on a plain-HTTP origin
    // (an insecure context) and log a console error on every page, so it is sent only when the deployment is secure.
    ...(secureFromEnv(env)
      ? [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ]
      : []),
  ];
}
