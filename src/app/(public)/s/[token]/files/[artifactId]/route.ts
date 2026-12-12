import { readSignerFile } from "@/server/esigning/public/read-signer-file";
import { allowLinkGet } from "../../_lib/allow-link-get";
import { fileHeaders } from "../../_lib/file-headers";
import { loadLinkContext } from "../../_lib/load-link-context";
import { redirectToLink } from "../../_lib/redirect-to-link";
import { refused } from "../../_lib/refused";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// One file the signer is listed for on the finish screen. Only the signer's own listed files; anything else is 404.
export async function GET(request: Request, { params }: { params: Promise<{ token: string; artifactId: string }> }): Promise<Response> {
  const { token, artifactId } = await params;
  try {
    const link = await loadLinkContext(token, request.headers.get("cookie"));
    if (!link) return refused(404);
    if (!(await allowLinkGet(token, request.headers))) return redirectToLink(token, "rate");
    // The code cookie has lapsed: send the signer back to the page, which offers the code again.
    if (link.session.recipient.requiresAccessCode && !link.accessVerified) {
      return new Response(null, { status: 303, headers: { Location: "/s/" + encodeURIComponent(token), "Cache-Control": "private, no-store" } });
    }
    const file = await readSignerFile(link.ctx, {
      envelopeId: link.envelopeId,
      recipientId: link.recipientId,
      accessVerified: link.accessVerified,
      now: link.now,
      artifactId,
    });
    if (!file) return refused(404);
    return new Response(file.bytes as Uint8Array<ArrayBuffer>, { status: 200, headers: fileHeaders(file.name, "application/pdf", file.bytes.byteLength) });
  } catch (err) {
    // Back to the page with a notice, never an empty browser page.
    logUnexpectedError("signing download", err);
    return redirectToLink(token, "failed");
  }
}
