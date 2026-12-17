import { readCappedForm } from "@/lib/http/read-capped-form";
import { FieldProblemsError } from "@/server/esigning/public/field-problems-error";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { allowLinkPost } from "../_lib/allow-link-post";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { noticeForError } from "../_lib/signing-notice";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refreshedAccessHeaders } from "../_lib/refreshed-access-headers";
import { refused } from "../_lib/refused";
import { sessionLapsed } from "../_lib/session-lapsed";
import { tooLarge } from "../_lib/too-large";

const FIELD_PREFIX = "field-";
// The signature and initials PNGs are each at most 512 KB as bytes, about 700 KB as a data URL; answers add little.
// 2 MB is the cap and still holds both.
const SIGN_BODY_BYTES = 2 * 1024 * 1024;

// The signing post. The signature and the initials are PNG data URLs from their canvases, sent as plain form fields with
// the field answers.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link || link.session.state !== "sign") {
    return redirectToLink(token, link && sessionLapsed(link.session) ? "session" : "conflict");
  }
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  const body = await readCappedForm(request, SIGN_BODY_BYTES);
  if (!body.ok) return body.status === 413 ? tooLarge() : refused(body.status);
  const signatureRaw = body.form.get("signature");
  const initialsRaw = body.form.get("initials");
  const inputs: Record<string, string> = {};
  for (const [key, value] of body.form.entries()) {
    if (key.startsWith(FIELD_PREFIX) && typeof value === "string") inputs[key.slice(FIELD_PREFIX.length)] = value;
  }
  try {
    await submitSignature(link.ctx, {
      envelopeId: link.envelopeId,
      recipientId: link.recipientId,
      signatureDataUrl: typeof signatureRaw === "string" && signatureRaw !== "" ? signatureRaw : null,
      initialsDataUrl: typeof initialsRaw === "string" && initialsRaw !== "" ? initialsRaw : null,
      inputs,
      accessVerified: link.accessVerified,
      portal: link.portal,
      now: link.now,
      ...clientInfo(request),
    });
    // A code signer keeps the session for the finish screen and its files.
    return redirectToLink(token, "signed", refreshedAccessHeaders(token, link));
  } catch (err) {
    // A failed attempt keeps the code session alive; the answers are kept in the browser (useSigningAnswers).
    const problems = err instanceof FieldProblemsError ? err.problems : [];
    return redirectToLink(token, noticeForError(err), refreshedAccessHeaders(token, link), problems);
  }
}
