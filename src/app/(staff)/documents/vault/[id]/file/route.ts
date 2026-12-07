import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { isMissingFileError } from "../../../_lib/is-missing-file-error";
import { getVaultDocumentFile } from "@/server/vault/get-vault-document-file";
import { buildVaultFileHeaders } from "./_lib/build-vault-file-headers";
import { textResponse } from "@/app/(staff)/deadlines/proof/[id]/_lib/text-response";

type RouteContext = { params: Promise<{ id: string }> };

// Streams the stored file of one live vault document. Needs vault read in the active workspace.
// PDFs and images are shown inline; other files download.
export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch {
    return textResponse(401, "Sign in to open this file.");
  }
  try {
    const { file, bytes } = await getVaultDocumentFile(ctx, id);
    return new Response(new Uint8Array(bytes), { headers: buildVaultFileHeaders(file, bytes.byteLength) });
  } catch (err) {
    if (err instanceof AppError) {
      if (err.httpStatus === 404) return textResponse(404, "File not found.");
      if (err.httpStatus === 403) return textResponse(403, "You do not have access to this file.");
      return textResponse(err.httpStatus, "Sign in to open this file.");
    }
    if (isMissingFileError(err)) return textResponse(404, "The stored file is missing.");
    return textResponse(500, "This file could not be opened.");
  }
}
