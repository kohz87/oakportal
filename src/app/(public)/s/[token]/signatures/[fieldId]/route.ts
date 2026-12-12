import { loadOtherSignatureFile } from "@/server/esigning/public/load-other-signature-file";
import { allowLinkGet } from "../../_lib/allow-link-get";
import { loadLinkContext } from "../../_lib/load-link-context";
import { refused } from "../../_lib/refused";

// One other signer's signature or initials picture on a signing link. Same checks and rate limits as the document route: only
// the link's own signer, after the access code, and only for boxes on their documents.
export async function GET(request: Request, { params }: { params: Promise<{ token: string; fieldId: string }> }): Promise<Response> {
  const { token, fieldId } = await params;
  try {
    const link = await loadLinkContext(token, request.headers.get("cookie"));
    if (!link) return refused(404);
    if (!(await allowLinkGet(token, request.headers))) return refused(404);
    const bytes = await loadOtherSignatureFile(link.ctx, {
      recipientId: link.recipientId,
      fieldId,
      accessVerified: link.accessVerified,
      now: link.now,
    });
    if (!bytes) return refused(404);
    return new Response(bytes as Uint8Array<ArrayBuffer>, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": "inline",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return refused(404);
  }
}
