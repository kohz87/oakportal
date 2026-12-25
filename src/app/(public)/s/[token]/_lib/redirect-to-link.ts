// Plain 303 back to the signing page, with a notice code, and for a refused sign the wrong field ids and reason codes.
// No message text and nothing the signer typed ever goes in the URL.
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import { MAX_PROBLEMS } from "./parse-field-problems";
import type { SigningNoticeCode } from "./signing-notice";

export function redirectToLink(token: string, notice?: SigningNoticeCode, extraHeaders: Record<string, string> = {}, problems: FieldProblem[] = []): Response {
  const base = "/s/" + encodeURIComponent(token);
  // As many as the page reads back, so a form with very many wrong fields cannot make an address too long to serve.
  const fields = problems.slice(0, MAX_PROBLEMS).map((p) => "&f=" + encodeURIComponent(p.fieldId) + "." + p.why + (p.at?.length ? "." + p.at.join("-") : "")).join("");
  const location = notice ? base + "?msg=" + notice + fields : base;
  return new Response(null, { status: 303, headers: { Location: location, ...extraHeaders } });
}
