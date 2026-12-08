import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { AD_HOC_FOLDER_NAME } from "@/lib/sharepoint/sharepoint-constants";

export type FilingRelink = Partial<
  Pick<EsigningSharePointFiling, "destinationKind" | "routingReason" | "intendedCompanyFolderId" | "intendedCompanyDriveId" | "intendedRelativePath" | "targetFileName" | "resolvedDestinationId" | "resolvedDestinationDriveId">
>;

const FORGET_DESTINATION = { targetFileName: null, resolvedDestinationId: null, resolvedDestinationDriveId: null } as const;

// A filing keeps the company folder it was queued with. When that folder was deleted, or the library was changed, the person links the company to a folder
// in the library now in use and presses Retry: this reads the company's link now (same connection and, when known, the library now in use) and returns the
// changes that point the filing at it (the saved destination and file name are cleared too, as they belong to the old folder). A generated document whose
// company has no link there is left as it is (it goes to a person). A signed copy whose company has no link there goes to Ad hoc signing instead. Returns
// nothing to change for a link that is the same, a filing with no company, no connection (SharePoint off), or a signed copy already going to Ad hoc signing.
export async function relinkFilingFolder(
  tx: ScopedTx,
  row: EsigningSharePointFiling,
  connector: { id: string; driveId: string | undefined } | null,
): Promise<FilingRelink> {
  // With SharePoint off there is no connection to look the link up in: nothing is rerouted then.
  if (!connector || !row.companyId) return {};
  const generated = row.generatedDocumentId !== null;
  if (!generated && row.destinationKind !== "INTENDED") return {};
  const mapped = await tx.companySharePointFolder.findFirst({ where: { companyId: row.companyId, connectorId: connector.id, ...(connector.driveId ? { driveId: connector.driveId } : {}) } });
  if (mapped) {
    if (mapped.folderItemId === row.intendedCompanyFolderId && mapped.driveId === row.intendedCompanyDriveId) return {};
    return { intendedCompanyFolderId: mapped.folderItemId, intendedCompanyDriveId: mapped.driveId, ...FORGET_DESTINATION };
  }
  if (generated) return {};
  const year = row.intendedRelativePath?.split("/").pop();
  return {
    destinationKind: "ORPHAN",
    routingReason: "NO_COMPANY_MAPPING",
    intendedCompanyFolderId: null,
    intendedCompanyDriveId: null,
    ...(year ? { intendedRelativePath: AD_HOC_FOLDER_NAME + "/" + year } : {}),
    ...FORGET_DESTINATION,
  };
}
