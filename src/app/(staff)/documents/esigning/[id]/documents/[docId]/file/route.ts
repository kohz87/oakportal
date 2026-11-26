import { requireCtx } from "@/lib/auth/require-ctx";
import { getEnvelopeDocumentFile } from "@/server/esigning/get-envelope-document-file";
import { fileResponse } from "../../../../_lib/file-response";
import { errorResponse } from "../../../../_lib/error-response";

type RouteContext = { params: Promise<{ id: string; docId: string }> };

// The original PDF of one envelope document, shown inline. Needs e-signing read in the active workspace.
export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id, docId } = await params;
  try {
    const ctx = await requireCtx();
    const file = await getEnvelopeDocumentFile(ctx, { envelopeId: id, envelopeDocumentId: docId });
    return fileResponse(file.bytes, file.type, file.name, true);
  } catch (err) {
    return errorResponse(err);
  }
}
