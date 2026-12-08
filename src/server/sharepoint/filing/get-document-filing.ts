import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface DocumentFiling {
  state: "filed" | "waiting" | "needs-person" | "closed";
  /** The file's address in SharePoint when filed; the page shows it as a link only when it is https. */
  webUrl: string | null;
}

// Where the current finalised version of a generated document stands in SharePoint, from the filing queued for that revision. Null when the document is
// not finalised, or nothing was queued for this version (no company, no linked folder, SharePoint off, or it is finalised only to go for signing).
// "Filed" means the file was uploaded; a filing a person closed by hand without that is "closed". For staff who can read generated documents.
export async function getDocumentFiling(ctx: Ctx, documentId: string): Promise<DocumentFiling | null> {
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const doc = await db.generatedDocument.findFirst({ where: { id: documentId }, select: { status: true, revision: true } });
  if (!doc || doc.status !== "FINALIZED") return null;
  const row = await db.esigningSharePointFiling.findFirst({
    where: { generatedDocumentId: documentId, generatedRevision: doc.revision },
    select: { status: true, filedAt: true, resolvedAt: true, uploadedWebUrl: true },
  });
  if (!row) return null;
  if (row.filedAt) return { state: "filed", webUrl: row.uploadedWebUrl };
  if (row.resolvedAt) return { state: "closed", webUrl: null };
  if (row.status === "REVIEW_REQUIRED" || row.status === "FAILED_PERMANENT") return { state: "needs-person", webUrl: null };
  return row.status === "COMPLETED" ? null : { state: "waiting", webUrl: null };
}
