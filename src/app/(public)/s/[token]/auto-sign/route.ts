import { applySavedSignature } from "@/server/esigning/public/apply-saved-signature";
import { FieldProblemsError } from "@/server/esigning/public/field-problems-error";
import { allowLinkPost } from "../_lib/allow-link-post";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refreshedAccessHeaders } from "../_lib/refreshed-access-headers";
import { noticeForError } from "../_lib/signing-notice";

// The confirm screen's button. Only a staff hand-off session (the portal cookie) may use it, and only on its own recipient.
// The body is not read: everything the one-press signing needs comes from the verified session and the saved picture.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link || !link.portal) return redirectToLink(token, "conflict");
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  try {
    const outcome = await applySavedSignature(link.ctx, {
      envelopeId: link.envelopeId,
      recipientId: link.recipientId,
      portal: link.portal,
      ...clientInfo(request),
      now: link.now,
    });
    const notice = outcome.kind === "fill" ? "saved-applied" : outcome.kind;
    return redirectToLink(token, notice, refreshedAccessHeaders(token, link));
  } catch (err) {
    // A saved answer that is refused names its box, as the signing post does.
    const problems = err instanceof FieldProblemsError ? err.problems : [];
    return redirectToLink(token, noticeForError(err), refreshedAccessHeaders(token, link), problems);
  }
}
