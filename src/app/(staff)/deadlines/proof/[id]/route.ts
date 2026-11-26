import { requireCtx } from "@/lib/auth/require-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { buildProofHeaders } from "./_lib/build-proof-headers";
import { textResponse } from "./_lib/text-response";

type RouteContext = { params: Promise<{ id: string }> };

// Streams the proof file of one deadline as a download. Only the file this occurrence was closed
// with is served, and only inside the active workspace.
export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch {
    return textResponse(401, "Sign in to open this file.");
  }
  try {
    await requirePermission(ctx, "deadlines", "read");
    const occurrence = await getScopedDb(ctx).deadlineOccurrence.findFirst({
      where: { id },
      select: { closedProofFileId: true },
    });
    if (!occurrence?.closedProofFileId) throw new NotFoundError("Proof not found.");
    const { file, bytes } = await readStoredFile(ctx, occurrence.closedProofFileId);
    return new Response(new Uint8Array(bytes), { headers: buildProofHeaders(file, bytes.byteLength) });
  } catch (err) {
    if (err instanceof AppError) return textResponse(err.httpStatus, err.httpStatus === 404 ? "Proof not found." : "You do not have access to this proof.");
    return textResponse(500, "This file could not be opened.");
  }
}
