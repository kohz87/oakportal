import type { ScopedTx } from "@/lib/db/scoped-types";
import { REOPENED_FILING_NOTE } from "@/lib/sharepoint/reopened-filing-note";

// Called inside the transaction that reopens a document: a filing of it that has not started (waiting, waiting for another try, needing a person, given up
// and not closed, or held by a worker whose lease ran out) is closed as not needed, so the reopened draft is never filed. It is marked COMPLETED with
// resolvedAt set and filedAt empty: that is how a closed-unfiled row is told from a filed one. A filing already done stays, and so does the file in
// SharePoint. One with a saved file name may already have uploaded: it is left for the job, which sends it to review (see closeStaleGeneratedFiling). One being
// uploaded this moment finishes. Returns how many were closed.
export async function cancelGeneratedDocumentFilings(tx: ScopedTx, workspaceId: string, documentId: string, now: Date = new Date()): Promise<number> {
  const closed = await tx.esigningSharePointFiling.updateMany({
    where: {
      workspaceId,
      generatedDocumentId: documentId,
      resolvedAt: null,
      targetFileName: null,
      OR: [{ status: { in: ["PENDING", "FAILED_RETRYABLE", "REVIEW_REQUIRED", "FAILED_PERMANENT"] } }, { status: "PROCESSING", leaseExpiresAt: { lt: now } }],
    },
    data: { status: "COMPLETED", resolvedAt: now, resolutionNote: REOPENED_FILING_NOTE, claimToken: null, leaseExpiresAt: null },
  });
  return closed.count;
}
