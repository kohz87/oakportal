import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { REQUEST_RESOURCE } from "./request-resource";

// Deletes a request that was never sent (with its recipients and items), for example when sending it right after
// creating it failed. A request that has been sent is left alone. Returns whether a draft was removed.
export async function discardDraftRequest(ctx: Ctx, requestId: string): Promise<boolean> {
  await requirePermission(ctx, REQUEST_RESOURCE, "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const removed = await tx.clientRequest.deleteMany({ where: { id: requestId, sentAt: null } });
    if (removed.count === 0) return false;
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_DISCARDED",
      resource: REQUEST_RESOURCE,
      resourceId: requestId,
      summary: "Discarded a draft document request that could not be sent",
    });
    return true;
  });
}
