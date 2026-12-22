import { NextResponse, type NextRequest } from "next/server";
import { SEEN_COOKIE_NAME_PLAIN, SEEN_COOKIE_NAME_SECURE } from "@/lib/auth/cookie-constants";
import { SESSION_COOKIE_NAME_PLAIN, SESSION_COOKIE_NAME_SECURE } from "@/lib/auth/cookie-secure";
import { isAuthPath, isPublicPath } from "@/lib/surface/path-rules";
import { sameHostRedirect } from "@/lib/http/same-host-redirect";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";

// Public surface: only the public paths exist, everything else is a 404. Server action and RSC calls get a 403.
// Staff surface: a missing session cookie sends the person to /login (with a notice when they had been signed in). The staff layout checks the session itself.
export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (process.env.APP_SURFACE === "public") {
    if (isServerActionRequest(request.headers)) return new NextResponse("Forbidden", { status: 403 });
    return isPublicPath(pathname) ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
  }

  if (isPublicPath(pathname) || isAuthPath(pathname)) return NextResponse.next();
  // The MCP endpoint does its own bearer-token authentication and has no session cookie.
  if (pathname === "/mcp") return NextResponse.next();
  if (request.cookies.has(SESSION_COOKIE_NAME_SECURE) || request.cookies.has(SESSION_COOKIE_NAME_PLAIN)) return NextResponse.next();

  // On the host the visitor used, so a LAN address (http://10.1.1.199:3100) is not turned into localhost.
  // A "was signed in" marker without a session cookie means the session ended (a remembered one reached its 14 days): say so.
  const wasSignedIn = request.cookies.has(SEEN_COOKIE_NAME_SECURE) || request.cookies.has(SEEN_COOKIE_NAME_PLAIN);
  return sameHostRedirect(request, "/login?" + (wasSignedIn ? "expired=1&" : "") + "next=" + encodeURIComponent(pathname + search));
}

// The upload routes (the staff Oakcloud backup upload, request upload, certificate PDF check, signing-page draft save, form save-draft, upload, submit, step, entries, remove-file, email-draft, email-copy and name-check) are excluded: while middleware matches, Next buffers a copy of the request body (up to
// middlewareClientMaxBodySize), which would let anyone make the public process hold a large body in memory before the
// route has checked the link. The routes reject server action and RSC headers itself. The staff backup upload (up to 50 GB) checks
// the session itself and must never be buffered.
export const config = {
  matcher: ["/((?!_next/static|_next/image|r/[^/]+/upload|verify/[^/]+/check|s/[^/]+/save|f/[^/]+/(?:save-draft|upload|submit|step|entries|remove-file|email-draft|email-copy|name-check)|setup/backup/import/upload).*)"],
};
