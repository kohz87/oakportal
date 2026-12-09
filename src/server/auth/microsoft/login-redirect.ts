import { NextResponse, type NextRequest } from "next/server";
import { sameHostRedirect } from "@/lib/http/same-host-redirect";
import { flowCookieOptions } from "./flow-cookie-options";
import { redirectBaseOf } from "./redirect-base-of";
import { MS_FLOW_COOKIE, type MsMessageKey } from "./microsoft-constants";

// Back to the login page with one fixed message (?ms=<key>), and the flow cookie cleared. Every callback outcome ends here or in the
// success redirect, so the cookie never outlives one try.
export function loginRedirect(request: NextRequest, message: MsMessageKey): NextResponse {
  const response = sameHostRedirect(request, "/login?ms=" + message, 303);
  response.cookies.set(MS_FLOW_COOKIE, "", flowCookieOptions(redirectBaseOf(request.headers)?.startsWith("https:") ?? false, true));
  return response;
}
