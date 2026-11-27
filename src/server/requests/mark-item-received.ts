import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { REQUEST_RESOURCE } from "./request-resource";
import { itemIdSchema } from "./schemas";
import { settleRequestAfterReceipt } from "./settle-request-after-receipt";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";

// Staff mark a checklist item received without a file (for example, a document that came by post or email).
// Only a sent request takes receipts: a draft has no link out yet, so nothing can have arrived for it.
export async function markItemReceived(ctx: Ctx, itemId: string): Promise<{ id: string; requestStatus: string }> {
  assertPersonWrite(ctx);
  const id = parseOrThrow(itemIdSchema, itemId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  const result = await getScopedDb(ctx).$transaction(async (tx) => {
    const item = await tx.documentRequestItem.findFirst({
      where: { id },
      select: { requestId: true, title: true, status: true },
    });
    if (!item) throw new NotFoundError("Checklist item not found.");
    if (item.status === "RECEIVED") throw new ConflictError("This item is already marked received.");
    const request = await tx.clientRequest.findFirst({ where: { id: item.requestId }, select: { status: true, sentAt: true } });
    if (!request || request.status === "REQUEST_CANCELLED") throw new ConflictError("This request is cancelled.");
    if (!request.sentAt) throw new ConflictError("This request has not been sent yet.");
    const marked = await tx.documentRequestItem.updateMany({
      where: { id, status: { not: "RECEIVED" } },
      data: { status: "RECEIVED", fulfilledByName: ctx.actorName ?? "Staff", fulfilledAt: new Date() },
    });
    if (marked.count === 0) throw new ConflictError("This item is already marked received.");
    const requestStatus = await settleRequestAfterReceipt(tx, item.requestId, ctx.userId);
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_ITEM_RECEIVED",
      resource: REQUEST_RESOURCE,
      resourceId: item.requestId,
      summary: "Marked \"" + item.title + "\" received",
    });
    return { id, requestId: item.requestId, requestStatus };
  });
  // The last item may have resolved the request: complete the Document request stage that sent it (never throws).
  await completeStagesLinkedTo(ctx.workspaceId, "DOCUMENT_REQUEST", result.requestId, "Document request");
  return { id: result.id, requestStatus: result.requestStatus };
}
