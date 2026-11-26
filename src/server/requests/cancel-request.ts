import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestIdSchema } from "./schemas";

// Cancels an open request. Its link stops working at once. A resolved or cancelled request cannot be cancelled again.
export async function cancelRequest(ctx: Ctx, requestId: string): Promise<{ id: string }> {
  assertPersonWrite(ctx);
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const request = await tx.clientRequest.findFirst({ where: { id }, select: { status: true } });
    if (!request) throw new NotFoundError("Document request not found.");
    if (request.status === "REQUEST_CANCELLED" || request.status === "REQUEST_RESOLVED") {
      throw new ConflictError("This request is already closed.");
    }
    await tx.clientRequest.update({
      where: { id },
      data: { status: "REQUEST_CANCELLED", cancelledAt: new Date(), nextReminderAt: null },
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_CANCELLED",
      resource: REQUEST_RESOURCE,
      resourceId: id,
      summary: "Cancelled a document request",
    });
    return { id };
  });
}
