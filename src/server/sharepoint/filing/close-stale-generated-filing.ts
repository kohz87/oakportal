import { writeAudit } from "@/lib/audit/write-audit";
import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { REOPENED_FILING_NOTE } from "@/lib/sharepoint/reopened-filing-note";
import { filingAuditTarget } from "./filing-audit-target";

const MAY_HAVE_UPLOADED_NOTE = "The document was reopened after an upload of this file was started. Look in the folder: if the file is there, mark this as done.";

// A generated-document filing is only for the version that was finalised. The row is stale when the document is gone or its revision is no longer the
// row's (reopening, or any change to the PDF, always raises it; archiving does not, and an archived document was finalised, so it is still filed). A stale row is
// closed as not needed, or, when it saved a file name (so a file may already be in SharePoint), sent to a person with a plain note. An audit entry records it.
// Returns "closed", "review", "lost" for a row that changed under it (nothing was changed then), or null for a current row, a signed copy or a filing already filed. The row is changed only while it still has the claimToken it
// was read with (and, to close it, still has no file name). Pass `tx` to do this inside the caller's transaction.
export async function closeStaleGeneratedFiling(ctx: Ctx, row: EsigningSharePointFiling, tx?: ScopedTx): Promise<"closed" | "review" | "lost" | null> {
  if (!row.generatedDocumentId || row.status === "COMPLETED") return null;
  if (!tx) return getScopedDb(ctx).$transaction((inner) => closeStaleGeneratedFiling(ctx, row, inner));
  const doc = await tx.generatedDocument.findFirst({ where: { id: row.generatedDocumentId }, select: { revision: true } });
  if (doc && doc.revision === row.generatedRevision) return null;
  const own = { id: row.id, claimToken: row.claimToken, resolvedAt: null, status: { not: "COMPLETED" as const } };
  const closing = row.targetFileName === null;
  const changed = closing
    ? await tx.esigningSharePointFiling.updateMany({ where: { ...own, targetFileName: null }, data: { status: "COMPLETED", resolvedAt: new Date(), resolutionNote: REOPENED_FILING_NOTE, claimToken: null, leaseExpiresAt: null } })
    : await tx.esigningSharePointFiling.updateMany({ where: own, data: { status: "REVIEW_REQUIRED", claimToken: null, leaseExpiresAt: null, lastError: MAY_HAVE_UPLOADED_NOTE, lastErrorCode: null } });
  if (changed.count !== 1) return "lost";
  await writeAudit(tx, ctx, {
    action: closing ? "ESIGNING_SHAREPOINT_FILING_CLOSED" : "ESIGNING_SHAREPOINT_FILING_REVIEW",
    ...filingAuditTarget(row),
    summary: (closing ? "Closed the SharePoint filing of " : "SharePoint filing needs a person: ") + row.documentTitleSnapshot + ". " + (closing ? REOPENED_FILING_NOTE : MAY_HAVE_UPLOADED_NOTE),
  });
  return closing ? "closed" : "review";
}
