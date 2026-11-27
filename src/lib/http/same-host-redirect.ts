import { NextResponse, type NextRequest } from "next/server";
import type { Env } from "./redirect-env";
import { trustedRedirectBase } from "./trusted-redirect-base";

// A redirect to a path on this install's own address. Next builds absolute redirect targets from the host it listens on
// ("localhost"), which sends a visitor on a LAN address (http://10.1.1.199:3200) to their own machine. The base is the request
// host only when it is an allowed host (the APP_URL host, or the address the server binds to); any other Host, such as the one a
// proxy rewrites to 127.0.0.1, gets APP_URL's origin. X-Forwarded-Host counts only when TRUST_PROXY=true. With no APP_URL and an
// unknown host it falls back to the request URL.
export function sameHostRedirect(request: NextRequest, path: string, status: 303 | 307 = 307, env: Env = process.env): NextResponse {
  const forwarded = env.TRUST_PROXY === "true" ? request.headers.get("x-forwarded-host")?.split(",")[0] : null;
  const base = trustedRedirectBase(forwarded ?? request.headers.get("host"), env) ?? request.url;
  return NextResponse.redirect(new URL(path, base), status);
}
