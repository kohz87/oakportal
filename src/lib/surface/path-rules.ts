// Pure path rules for the middleware. No Next imports, so they can be unit tested and run anywhere.

const PUBLIC_PREFIXES = ["/s/", "/f/", "/r/", "/verify/", "/_next/static/", "/_next/image"];
const AUTH_PATHS = ["/login", "/forgot-password", "/reset-password"];

// Trailing slashes do not change the page: "/login/" is "/login".
function withoutTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

// Paths the public process serves: client pages, certificate checks, Next assets and favicons.
export function isPublicPath(path: string): boolean {
  return (
    withoutTrailingSlash(path) === "/verify" ||
    PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
    path.startsWith("/favicon")
  );
}

// Sign-in, forgot-password and reset-password pages. They work without a session cookie.
export function isAuthPath(path: string): boolean {
  return AUTH_PATHS.includes(withoutTrailingSlash(path));
}

// Only same-site relative paths may be used after sign-in. Anything else falls back to "/".
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (/[\x00-\x1f]/.test(raw)) return "/";
  return raw;
}
