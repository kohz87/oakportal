import { loadSignerDocumentFile } from "@/server/esigning/public/load-signer-document-file";
import { allowLinkGet } from "../../../_lib/allow-link-get";
import { loadLinkContext } from "../../../_lib/load-link-context";
import { refused } from "../../../_lib/refused";

// One document of a signing link, shown inline. Only the signer it is assigned to gets it, and only while signing.
export async function GET(request: Request, { params }: { params: Promise<{ token: string; docId: string }> }): Promise<Response> {
  const { token, docId } = await params;
  try {
    const link = await loadLinkContext(token, request.headers.get("cookie"));
    if (!link) return refused(404);
    if (!(await allowLinkGet(token, request.headers))) return refused(404);
    const file = await loadSignerDocumentFile(link.ctx, {
      recipientId: link.recipientId,
      documentId: docId,
      accessVerified: link.accessVerified,
      now: link.now,
    });
    if (!file) return refused(404);
    return new Response(file.bytes as Uint8Array<ArrayBuffer>, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        "Content-Length": String(file.bytes.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return refused(404);
  }
}
