import type { EsigningSharePointDestinationKind, EsigningSharePointFilingStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { MIGRATED_FILING_NOTE_START } from "@/lib/sharepoint/migrated-filing-note";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface EnvelopeFilingRow {
  id: string;
  /** The envelope document the signed copy belongs to. */
  documentId: string | null;
  title: string;
  status: EsigningSharePointFilingStatus;
  destinationKind: EsigningSharePointDestinationKind;
  /** "Signed documents/2026" or "Ad hoc signing/2026". */
  relativePath: string | null;
  /** A person closed it with "Mark as done" without the app filing it. */
  closedByHand: boolean;
  /** The name of the company folder it goes into now, when that link is known. */
  folderName: string | null;
  /** That folder's web address, which says which folders it sits in. */
  folderWebUrl: string | null;
  filedAt: Date | null;
  /** The file in SharePoint, only once filed. */
  webUrl: string | null;
  lastError: string | null;
  /** "Retry" may be used (e-signing update): not resolved, failed or waiting for a person, and not a filing brought over from Oakcloud. */
  canRetry: boolean;
  /** "Mark as done" may be used: retryable, but no longer tried on its own. */
  canClose: boolean;
}

const RETRYABLE: readonly string[] = ["FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"];

// What became of one envelope's signed copies in SharePoint, from the filing rows themselves (the envelope's own "save to SharePoint" flag is not used:
// every completed envelope is filed while SharePoint is on). Filings a person closed by hand are told apart, as the note may say it was not filed at all. For staff who can read e-signing.
export async function listEnvelopeFilings(ctx: Ctx, envelopeId: string): Promise<EnvelopeFilingRow[]> {
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.esigningSharePointFiling.findMany({
    where: { envelopeId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, envelopeDocumentId: true, documentTitleSnapshot: true, status: true, destinationKind: true, intendedRelativePath: true,
      intendedCompanyFolderId: true, resolvedAt: true, filedAt: true, uploadedWebUrl: true, lastError: true,
    },
  });
  const folderIds = rows.flatMap((row) => (row.intendedCompanyFolderId ? [row.intendedCompanyFolderId] : []));
  const links = folderIds.length === 0 ? [] : await scoped.companySharePointFolder.findMany({ where: { folderItemId: { in: folderIds } }, select: { folderItemId: true, folderName: true, folderWebUrl: true } });
  return rows.map((row) => {
    const canRetry = row.resolvedAt === null && RETRYABLE.includes(row.status) && !row.lastError?.startsWith(MIGRATED_FILING_NOTE_START);
    const link = links.find((entry) => entry.folderItemId === row.intendedCompanyFolderId);
    return {
      id: row.id,
      documentId: row.envelopeDocumentId,
      title: row.documentTitleSnapshot,
      status: row.status,
      destinationKind: row.destinationKind,
      relativePath: row.intendedRelativePath,
      closedByHand: row.resolvedAt !== null && row.status !== "COMPLETED",
      folderName: link?.folderName ?? null,
      folderWebUrl: link?.folderWebUrl ?? null,
      filedAt: row.filedAt,
      webUrl: row.status === "COMPLETED" ? row.uploadedWebUrl : null,
      lastError: row.lastError,
      canRetry,
      canClose: canRetry && row.status !== "FAILED_RETRYABLE",
    };
  });
}
