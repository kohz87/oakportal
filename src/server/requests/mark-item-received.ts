import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { REQUEST_RESOURCE } from "./request-resource";
import { itemIdSchema } from "./schemas";
import { settleRequestAfterReceipt } from "./settle-request-after-receipt";

// Staff mark a checklist item received without a file (for example, a document that came by post or email).
export async function markItemReceived(ctx: Ctx, itemId: string): Promise<{ id: string; requestStatus: string }> {
  const id = parseOrThrow(itemIdSchema, itemId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const item = await tx.documentRequestItem.findFirst({
      where: { id },
      select: { requestId: true, title: true, status: true },
    });
    if (!item) throw new NotFoundError("Checklist item not found.");
    if (item.status === "RECEIVED") throw new ConflictError("This item is already marked received.");
    const request = await tx.clientRequest.findFirst({ where: { id: item.requestId }, select: { status: true } });
    if (!request || request.status === "REQUEST_CANCELLED") throw new ConflictError("This request is cancelled.");
    await tx.documentRequestItem.update({
      where: { id },
      data: { status: "RECEIVED", fulfilledByName: ctx.actorName ?? "Staff", fulfilledAt: new Date() },
    });
    const requestStatus = await settleRequestAfterReceipt(tx, item.requestId, ctx.userId);
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_ITEM_RECEIVED",
      resource: REQUEST_RESOURCE,
      resourceId: item.requestId,
      summary: "Marked \"" + item.title + "\" received",
    });
    return { id, requestStatus };
  });
}
