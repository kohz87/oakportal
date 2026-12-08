import type { EsigningSharePointFilingStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { MIGRATED_FILING_NOTE_START } from "@/lib/sharepoint/migrated-filing-note";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface FilingListRow {
  id: string;
  /** The envelope the signed copy belongs to; null for a generated document. */
  envelopeId: string | null;
  /** The generated document this filing was queued for; null for a signed copy. */
  generatedDocumentId: string | null;
  documentTitle: string;
  companyName: string | null;
  destination: string;
  status: EsigningSharePointFilingStatus;
  attempts: number;
  nextTryAt: Date | null;
  error: string | null;
}

const OPEN: EsigningSharePointFilingStatus[] = ["PENDING", "PROCESSING", "FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"];
const SHOWN = 50;

// The signed copies and finalised generated documents still on their way to SharePoint or stuck: waiting, being filed, waiting for another try, given up, or needing a person. Filed
// ones and ones a person already resolved are not listed. For staff who can read e-signing.
export async function listSharePointFilings(ctx: Ctx): Promise<FilingListRow[]> {
  await requirePermission(ctx, "esigning", "read");
  const rows = await getScopedDb(ctx).esigningSharePointFiling.findMany({
    where: { status: { in: OPEN }, resolvedAt: null, OR: [{ lastError: null }, { NOT: { lastError: { startsWith: MIGRATED_FILING_NOTE_START } } }] },
    orderBy: { createdAt: "asc" },
    take: SHOWN,
  });
  return rows.map((row) => ({
    id: row.id,
    envelopeId: row.envelopeId,
    generatedDocumentId: row.generatedDocumentId,
    documentTitle: row.documentTitleSnapshot,
    companyName: row.companyNameSnapshot,
    destination: row.destinationKind === "ORPHAN" ? "Ad hoc signing" : "Company folder",
    status: row.status,
    attempts: row.attempts,
    nextTryAt: row.status === "FAILED_RETRYABLE" ? row.availableAt : null,
    error: row.lastError,
  }));
}
