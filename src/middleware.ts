import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { isAuthPath, isPublicPath } from "@/lib/surface/path-rules";

// Public surface: only the public paths exist, everything else is a 404.
// Staff surface: a missing session cookie sends the person to /login. The staff layout checks the session itself.
export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (process.env.APP_SURFACE === "public") {
    return isPublicPath(pathname) ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
  }

  if (isPublicPath(pathname) || isAuthPath(pathname)) return NextResponse.next();
  if (request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
