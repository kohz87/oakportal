import { NextResponse, type NextRequest } from "next/server";
import { COMPANY_COOKIE } from "@/components/shell/shell-keys";
import { safeNextPath } from "../../_shared/safe-next-path";

// Clears the top-bar company choice and redirects to the page it came from, so removing a company chip works without
// JavaScript. It changes only a view preference, never data.
export function GET(request: NextRequest): NextResponse {
  const target = safeNextPath(request.nextUrl.searchParams.get("next"));
  const response = NextResponse.redirect(new URL(target, request.url), 303);
  response.cookies.set(COMPANY_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
