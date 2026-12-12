import { requestAccessCode } from "@/server/esigning/public/request-access-code";
import { allowLinkPost } from "../_lib/allow-link-post";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { needsCodeForFiles } from "../_lib/needs-code-for-files";
import { noticeForError } from "../_lib/signing-notice";
import { redirectToLink } from "../_lib/redirect-to-link";

// Sends a one-time code to the signer's email.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  // Also open to a signer who has signed and needs the code again to reach the files.
  if (!link || (link.session.state !== "code" && !needsCodeForFiles(link.session, link.accessVerified))) return redirectToLink(token, "conflict");
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  try {
    await requestAccessCode(link.ctx, { recipientId: link.recipientId, ip: clientInfo(request).ip });
    return redirectToLink(token, "code-sent");
  } catch (err) {
    return redirectToLink(token, noticeForError(err));
  }
}
