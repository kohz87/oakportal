import { writeAudit } from "@/lib/audit/write-audit";
import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { READING_MARK } from "@/server/esigning/plain-document-title";
import { loadSharePointConnector } from "../load-sharepoint-connector";
import { openSharePoint } from "../open-sharepoint";
import { filingAuditTarget } from "./filing-audit-target";
import { FilingNeedsReview } from "./filing-needs-review";
import { fileSignedCopy } from "./file-signed-copy";
import { recordFilingFailure } from "./record-filing-failure";

// Runs one claimed filing to its end: uploaded and recorded (COMPLETED, with the item's ID and address), or a failure recorded for retry or review.
// The row is updated only while this worker still holds its claimToken, so a worker that lost its lease changes nothing.
export async function processClaimedFiling(ctx: Ctx, row: EsigningSharePointFiling): Promise<"filed" | "failed"> {
  try {
    const connector = await loadSharePointConnector(ctx);
    // SharePoint switched off (or no site) after the claim: the filing goes back to waiting, and the counted try is given back. Not a matter for a person.
    if (!connector) {
      await getScopedDb(ctx).esigningSharePointFiling.updateMany({
        where: { id: row.id, claimToken: row.claimToken },
        data: { status: "PENDING", claimToken: null, leaseExpiresAt: null, claimedAt: null, attempts: { decrement: 1 } },
      });
      return "failed";
    }
    if (connector.id !== row.connectorId) throw new FilingNeedsReview("SharePoint was set up again under a new connection after this was queued. Retry files it through the connection now in use.");
    const access = await openSharePoint(connector);
    const item = await fileSignedCopy(ctx, access, row);
    const now = new Date();
    const done = await getScopedDb(ctx).$transaction(async (tx) => {
      const moved = await tx.esigningSharePointFiling.updateMany({
        where: { id: row.id, claimToken: row.claimToken },
        data: {
          status: "COMPLETED",
          claimToken: null,
          leaseExpiresAt: null,
          uploadedDriveId: access.driveId,
          uploadedItemId: item.id,
          uploadedWebUrl: item.webUrl,
          uploadedFileName: item.name,
          filedAt: now,
          lastError: null,
          lastErrorCode: null,
        },
      });
      if (moved.count !== 1) return false;
      await writeAudit(tx, ctx, {
        action: "ESIGNING_SHAREPOINT_FILED",
        ...filingAuditTarget(row),
        summary: (row.generatedDocumentId || row.documentTitleSnapshot.endsWith(READING_MARK) ? "Filed " : "Filed the signed copy of ") + row.documentTitleSnapshot + " in SharePoint as " + item.name,
      });
      return true;
    });
    return done ? "filed" : "failed";
  } catch (err) {
    await recordFilingFailure(ctx, row, err);
    return "failed";
  }
}
