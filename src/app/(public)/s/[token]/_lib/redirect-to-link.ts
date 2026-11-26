// Plain 303 back to the signing page, with a notice code only. No message text ever goes in the URL.
import type { SigningNoticeCode } from "./signing-notice";

export function redirectToLink(token: string, notice?: SigningNoticeCode, extraHeaders: Record<string, string> = {}): Response {
  const base = "/s/" + encodeURIComponent(token);
  const location = notice ? base + "?msg=" + notice : base;
  return new Response(null, { status: 303, headers: { Location: location, ...extraHeaders } });
}
