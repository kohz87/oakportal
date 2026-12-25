import { recordConsent } from "@/server/esigning/public/record-consent";
import { allowLinkPost } from "../_lib/allow-link-post";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { noticeForError } from "../_lib/signing-notice";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refreshedAccessHeaders } from "../_lib/refreshed-access-headers";

// Records the consent. Plain form post from the signing page; answers 303 back to it.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link || link.session.state !== "consent") return redirectToLink(token, "conflict");
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  const info = clientInfo(request);
  try {
    await recordConsent(link.ctx, { recipientId: link.recipientId, envelopeId: link.envelopeId, sessionVersion: link.session.recipient.sessionVersion, accessVerified: link.accessVerified, ...info, now: link.now, portal: link.portal });
    // No notice: the next screen says enough, and a banner would push the document down.
    return redirectToLink(token, undefined, link.portal ? refreshedAccessHeaders(token, link) : undefined);
  } catch (err) {
    return redirectToLink(token, noticeForError(err));
  }
}
