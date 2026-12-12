import { buildSignerZip } from "@/server/esigning/public/build-signer-zip";
import { allowLinkGet } from "../_lib/allow-link-get";
import { fileHeaders } from "../_lib/file-headers";
import { loadLinkContext } from "../_lib/load-link-context";
import { redirectToLink } from "../_lib/redirect-to-link";
import { refused } from "../_lib/refused";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Every file the signer is listed for, in one zip. The same checks as one file.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  try {
    const link = await loadLinkContext(token, request.headers.get("cookie"));
    if (!link) return refused(404);
    if (!(await allowLinkGet(token, request.headers))) return redirectToLink(token, "rate");
    if (link.session.recipient.requiresAccessCode && !link.accessVerified) {
      return new Response(null, { status: 303, headers: { Location: "/s/" + encodeURIComponent(token), "Cache-Control": "private, no-store" } });
    }
    const zip = await buildSignerZip(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now });
    if (!zip) return refused(404);
    return new Response(zip.bytes as Uint8Array<ArrayBuffer>, { status: 200, headers: fileHeaders(zip.name, "application/zip", zip.bytes.byteLength) });
  } catch (err) {
    // Back to the page with a notice, never an empty browser page.
    logUnexpectedError("signing download", err);
    return redirectToLink(token, "failed");
  }
}
