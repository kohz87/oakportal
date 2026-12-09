import type { EsigningSharePointFilingStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { FILING_LIST_LIMIT, openFilingWhere } from "./open-filing-where";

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

// The signed copies and finalised generated documents still on their way to SharePoint or stuck: waiting, being filed, waiting for another try, given up, or needing a person. Filed
// ones and ones a person already resolved are not listed. Only the first FILING_LIST_LIMIT are shown, the ones that need a person first, so waiting ones never push them out of
// view (countUnlistedSharePointFilings says how many are left out). For staff who can read e-signing.
export async function listSharePointFilings(ctx: Ctx): Promise<FilingListRow[]> {
  await requirePermission(ctx, "esigning", "read");
  const filings = getScopedDb(ctx).esigningSharePointFiling;
  const stuck = await filings.findMany({ where: { AND: [openFilingWhere(), { status: { in: ["REVIEW_REQUIRED", "FAILED_PERMANENT"] } }] }, orderBy: { createdAt: "asc" }, take: FILING_LIST_LIMIT });
  const others = stuck.length >= FILING_LIST_LIMIT ? [] : await filings.findMany({ where: { AND: [openFilingWhere(), { status: { in: ["PENDING", "PROCESSING", "FAILED_RETRYABLE"] } }] }, orderBy: { createdAt: "asc" }, take: FILING_LIST_LIMIT - stuck.length });
  const rows = [...stuck, ...others];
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
