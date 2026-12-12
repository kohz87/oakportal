import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { readCappedForm } from "@/lib/http/read-capped-form";
import { ACCESS_SESSION_TTL_MS, makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { verifyAccessCode } from "@/server/esigning/public/verify-access-code";
import { allowLinkPost } from "../_lib/allow-link-post";
import { accessCookieHeader } from "../_lib/access-cookie-header";
import { clientInfo } from "../_lib/client-info";
import { loadLinkContext } from "../_lib/load-link-context";
import { needsCodeForFiles } from "../_lib/needs-code-for-files";
import { noticeForError } from "../_lib/signing-notice";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refused } from "../_lib/refused";
import { tooLarge } from "../_lib/too-large";

const SMALL_BODY_BYTES = 4 * 1024;

// Checks the one-time code. On success sets the per-recipient cookie and answers 303 to the signing page.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  // Also open to a signer who has signed and needs the code again to reach the files.
  if (!link || (link.session.state !== "code" && !needsCodeForFiles(link.session, link.accessVerified))) return redirectToLink(token, "conflict");
  if (!(await allowLinkPost(token, request.headers))) return redirectToLink(token, "rate");
  const body = await readCappedForm(request, SMALL_BODY_BYTES);
  if (!body.ok) return body.status === 413 ? tooLarge() : refused(body.status);
  const raw = body.form.get("code");
  const code = typeof raw === "string" ? raw : "";
  const info = clientInfo(request);
  try {
    const result = await verifyAccessCode(link.ctx, { recipientId: link.recipientId, code, ...info, now: link.now });
    if (result.kind === "ok") {
      const value = makeAccessSessionValue(getEncryptionKey(), link.recipientId, link.session.recipient.sessionVersion, link.now.getTime());
      return redirectToLink(token, "code-ok", {
        "Set-Cookie": accessCookieHeader(token, link.recipientId, value, Math.floor(ACCESS_SESSION_TTL_MS / 1000)),
      });
    }
    if (result.kind === "wrong") return redirectToLink(token, "code-wrong");
    if (result.kind === "locked") return redirectToLink(token, "code-locked");
    return redirectToLink(token, "code-expired");
  } catch (err) {
    return redirectToLink(token, noticeForError(err));
  }
}
