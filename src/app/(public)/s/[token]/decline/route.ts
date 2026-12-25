import { readCappedForm } from "@/lib/http/read-capped-form";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { allowLinkPost } from "../_lib/allow-link-post";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { noticeForError } from "../_lib/signing-notice";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refused } from "../_lib/refused";
import { sessionLapsed } from "../_lib/session-lapsed";
import { tooLarge } from "../_lib/too-large";

const SMALL_BODY_BYTES = 16 * 1024;

// Declines to sign with a reason. The envelope stops for everyone.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link) return redirectToLink(token, "conflict");
  if (sessionLapsed(link.session)) return redirectToLink(token, "session");
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  const body = await readCappedForm(request, SMALL_BODY_BYTES);
  if (!body.ok) return body.status === 413 ? tooLarge() : refused(body.status);
  const raw = body.form.get("reason");
  const reason = typeof raw === "string" ? raw : "";
  try {
    await declineToSign(link.ctx, {
      envelopeId: link.envelopeId,
      recipientId: link.recipientId,
      sessionVersion: link.session.recipient.sessionVersion,
      reason,
      accessVerified: link.accessVerified,
      ...clientInfo(request),
      now: link.now,
    });
    return redirectToLink(token, "declined");
  } catch (err) {
    return redirectToLink(token, noticeForError(err));
  }
}
