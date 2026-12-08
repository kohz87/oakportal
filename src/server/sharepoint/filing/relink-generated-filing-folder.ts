import type { EsigningSharePointFiling, Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";

// A generated-document filing keeps the company's folder it was queued with. When that folder was deleted in SharePoint, the person links the company to a
// folder again and presses Retry: this reads the company's link now, and returns the changes that point the filing at it (the saved destination and file
// name are cleared too, as they belong to the old folder). Returns nothing to change for a signed copy, a company with no link, or a link that is the same.
export async function relinkGeneratedFilingFolder(tx: ScopedTx, row: EsigningSharePointFiling, connectorId: string): Promise<Prisma.EsigningSharePointFilingUncheckedUpdateManyInput> {
  if (!row.generatedDocumentId || !row.companyId) return {};
  const mapped = await tx.companySharePointFolder.findFirst({ where: { companyId: row.companyId, connectorId } });
  if (!mapped || (mapped.folderItemId === row.intendedCompanyFolderId && mapped.driveId === row.intendedCompanyDriveId)) return {};
  return { intendedCompanyFolderId: mapped.folderItemId, intendedCompanyDriveId: mapped.driveId, targetFileName: null, resolvedDestinationId: null, resolvedDestinationDriveId: null };
}
