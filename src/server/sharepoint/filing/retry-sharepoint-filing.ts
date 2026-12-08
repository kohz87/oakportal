import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { MIGRATED_FILING_NOTE_START } from "@/lib/sharepoint/migrated-filing-note";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadSharePointConnector } from "../load-sharepoint-connector";
import { filingRefSchema } from "../schemas";

// Puts a filing that is waiting for another try, was given up or needs a person back in the queue with a fresh count of tries. The next run of the
// job files it, through the connection now in use. A filing being worked on, or already filed, is refused.
export async function retrySharePointFiling(ctx: Ctx, input: unknown): Promise<void> {
  const { filingId } = parseOrThrow(filingRefSchema, input);
  await requirePermission(ctx, "esigning", "update");
  // A connector that was deleted and made again has a new ID, and the library may have changed: the filing is pointed at the connection and library now in
// use, or it could never succeed.
  const connector = await loadSharePointConnector(ctx);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.esigningSharePointFiling.findFirst({ where: { id: filingId } });
    if (!row) throw new NotFoundError("Filing not found.");
    const moved = await tx.esigningSharePointFiling.updateMany({
      where: { id: filingId, status: { in: ["FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"] }, OR: [{ lastError: null }, { NOT: { lastError: { startsWith: MIGRATED_FILING_NOTE_START } } }] },
      data: { status: "PENDING", connectorId: connector?.id, orphanDriveId: connector?.values.driveId, ...(connector && connector.id !== row.connectorId ? { targetFileName: null, resolvedDestinationId: null, resolvedDestinationDriveId: null } : {}), attempts: 0, availableAt: new Date(), claimToken: null, leaseExpiresAt: null, lastError: null, lastErrorCode: null, resolvedAt: null, resolvedById: null, resolutionNote: null },
    });
    if (moved.count !== 1) throw new ConflictError("This filing is being worked on, is already filed, or was brought over from Oakcloud.");
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SHAREPOINT_FILING_RETRIED",
      resource: "esigning",
      resourceId: row.envelopeId,
      summary: "Queued the SharePoint filing of " + row.documentTitleSnapshot + " again",
    });
  });
}
