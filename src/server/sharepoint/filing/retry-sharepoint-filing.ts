import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { MIGRATED_FILING_NOTE_START } from "@/lib/sharepoint/migrated-filing-note";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadSharePointConnector } from "../load-sharepoint-connector";
import { filingRefSchema } from "../schemas";
import { closeStaleGeneratedFiling } from "./close-stale-generated-filing";
import { relinkFilingFolder } from "./relink-filing-folder";
import { filingAuditTarget } from "./filing-audit-target";

const NOT_RETRYABLE = "This filing is being worked on, is already filed or marked as done, or was brought over from Oakcloud.";

// Puts a filing that is waiting for another try, was given up or needs a person back in the queue with a fresh count of tries. The next run of the
// job files it, through the connection now in use. A filing being worked on, or already filed, is refused, and so is one of a generated document that was reopened since.
export async function retrySharePointFiling(ctx: Ctx, input: unknown): Promise<void> {
  const { filingId } = parseOrThrow(filingRefSchema, input);
  await requirePermission(ctx, "esigning", "update");
  // A connector that was deleted and made again has a new ID, and the library may have changed: the filing is pointed at the connection and library now in
// use, or it could never succeed.
  const connector = await loadSharePointConnector(ctx);
  const stale = await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.esigningSharePointFiling.findFirst({ where: { id: filingId } });
    if (!row) throw new NotFoundError("Filing not found.");
    // Status first: a filing being worked on, or already filed, is refused before anything else is looked at.
    if (row.resolvedAt || !["FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"].includes(row.status)) throw new ConflictError(NOT_RETRYABLE);
    // A generated document reopened since the filing was queued is not filed again. Closed here, with its audit entry; the person is told after.
    const closed = await closeStaleGeneratedFiling(ctx, row, tx);
    if (closed === "lost") throw new ConflictError(NOT_RETRYABLE);
    if (closed) return closed;
    // Pointed at the company's folder in the connection and library now in use (Ad hoc signing for a signed copy whose company has no link there).
    const relinked = await relinkFilingFolder(tx, row, connector ? { id: connector.id, driveId: connector.values.driveId } : null);
    const relinking = Object.keys(relinked).length > 0;
    const toAdHoc = relinked.destinationKind === "ORPHAN";
    // The connection or library the filing goes to changes with Retry: the audit entry says so, not only when the company's folder changed.
    const libraryChanged = connector !== null && (connector.id !== row.connectorId || connector.values.driveId !== row.orphanDriveId);
    const moved = await tx.esigningSharePointFiling.updateMany({
      where: { id: filingId, resolvedAt: null, status: { in: ["FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"] }, OR: [{ lastError: null }, { NOT: { lastError: { startsWith: MIGRATED_FILING_NOTE_START } } }] },
      data: { status: "PENDING", connectorId: connector?.id, orphanDriveId: connector?.values.driveId, ...(connector && connector.id !== row.connectorId ? { targetFileName: null, resolvedDestinationId: null, resolvedDestinationDriveId: null } : {}), ...relinked, attempts: 0, availableAt: new Date(), claimToken: null, leaseExpiresAt: null, lastError: null, lastErrorCode: null, resolvedAt: null, resolvedById: null, resolutionNote: null },
    });
    if (moved.count !== 1) throw new ConflictError(NOT_RETRYABLE);
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SHAREPOINT_FILING_RETRIED",
      ...filingAuditTarget(row),
      summary:
        "Queued the SharePoint filing of " + row.documentTitleSnapshot + " again" +
        (toAdHoc ? ", to Ad hoc signing: the company has no folder link in the library now set up" : relinking ? ", pointed at the company's folder link now" : "") +
        (libraryChanged ? (relinking ? "; " : ", ") + "in the connection and library now set up" : ""),
      ...(relinking || libraryChanged
        ? {
            before: { destinationKind: row.destinationKind, intendedCompanyFolderId: row.intendedCompanyFolderId, intendedCompanyDriveId: row.intendedCompanyDriveId, connectorId: row.connectorId, libraryId: row.orphanDriveId },
            after: {
              destinationKind: relinked.destinationKind ?? row.destinationKind,
              intendedCompanyFolderId: "intendedCompanyFolderId" in relinked ? (relinked.intendedCompanyFolderId ?? null) : row.intendedCompanyFolderId,
              intendedCompanyDriveId: "intendedCompanyDriveId" in relinked ? (relinked.intendedCompanyDriveId ?? null) : row.intendedCompanyDriveId,
              connectorId: connector?.id ?? row.connectorId,
              libraryId: connector?.values.driveId ?? row.orphanDriveId,
            },
          }
        : {}),
    });
    return null;
  });
  if (stale === "closed") throw new ConflictError("This document was reopened after the filing was queued, so it is not filed. Finalise it again to file the new version.");
  if (stale === "review") throw new ConflictError("This document was reopened after the filing was queued, and a file may already be in SharePoint. The filing was sent to the list for a person to check.");
}
