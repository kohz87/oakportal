import { NextResponse, type NextRequest } from "next/server";

const HOST_PATTERN = /^[A-Za-z0-9.-]+(:\d{1,5})?$|^\[[0-9A-Fa-f:]+\](:\d{1,5})?$/;

// A redirect to a path on the host the visitor used. Next builds absolute redirect targets from the host it listens on
// ("localhost"), which sends a visitor on a LAN address (http://10.1.1.199:3100) to a page on their own machine. This reads the
// Host header (only when it looks like a plain host[:port]) and falls back to the request URL.
export function sameHostRedirect(request: NextRequest, path: string, status: 303 | 307 = 307): NextResponse {
  const host = request.headers.get("host");
  const base = host && HOST_PATTERN.test(host) ? request.nextUrl.protocol + "//" + host : request.url;
  return NextResponse.redirect(new URL(path, base), status);
}
