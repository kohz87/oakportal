import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { AD_HOC_FOLDER_NAME, SIGNED_FOLDER_NAME } from "@/lib/sharepoint/sharepoint-constants";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { plainDocumentTitle, READING_MARK } from "@/server/esigning/plain-document-title";
import { loadSharePointConnector } from "../load-sharepoint-connector";
import type { SignedCopyForFiling } from "./signed-copy-for-filing";

// The filing rows to queue for the signed copies of a completed envelope, or none when SharePoint has no site. Everything is read here, before the
// completion's own transaction, and any failure gives none: SharePoint can never stop an envelope from completing.
// Where a copy goes: the company's mapped folder (a link in the library now set up, when the connection names one; one in an older library does not count) › "Signed documents › <year>"; with no company, or no mapped folder, the library's
// "Ad hoc signing › <year>" (ORPHAN). The year is the year of completion in Singapore. The relative path is kept in intendedRelativePath for both. An
// orphan's folder is not looked up yet (Microsoft is not called here): orphanFolderItemId "root" means "under the top of the library", and an empty
// orphanDriveId the connector's own library; the job fills in the resolved folder.
export async function planSignedCopyFilings(
  ctx: Ctx,
  envelope: { id: string; companyId: string | null; completedAt: Date | null },
  companyName: string | null,
  copies: readonly SignedCopyForFiling[],
): Promise<Prisma.EsigningSharePointFilingCreateManyInput[]> {
  try {
    const connector = await loadSharePointConnector(ctx);
    if (!connector || copies.length === 0) return [];
    const mapped = envelope.companyId
      ? await getScopedDb(ctx).companySharePointFolder.findFirst({ where: { companyId: envelope.companyId, connectorId: connector.id, ...(connector.values.driveId ? { driveId: connector.values.driveId } : {}) } })
      : null;
    const year = String(singaporeParts(envelope.completedAt ?? new Date()).year);
    return copies.map((copy) => ({
      workspaceId: ctx.workspaceId,
      envelopeId: envelope.id,
      envelopeDocumentId: copy.documentId,
      companyId: envelope.companyId,
      connectorId: connector.id,
      destinationKind: mapped ? "INTENDED" : "ORPHAN",
      routingReason: mapped ? (copy.fromGenerated ? "NO_TEMPLATE_PATH" : "MANUAL_DOCUMENT") : "NO_COMPANY_MAPPING",
      configVersion: 1,
      companyNameSnapshot: companyName,
      documentTitleSnapshot: plainDocumentTitle(copy.fileName) + (copy.isSigned ? "" : READING_MARK),
      intendedCompanyDriveId: mapped?.driveId ?? null,
      intendedCompanyFolderId: mapped?.folderItemId ?? null,
      intendedRelativePath: (mapped ? SIGNED_FOLDER_NAME : AD_HOC_FOLDER_NAME) + "/" + year,
      orphanDriveId: connector.values.driveId,
      orphanFolderItemId: "root",
      sourceSignedHash: copy.sha256,
      sourceSize: copy.size,
    }));
  } catch (err) {
    logUnexpectedError("Planning the SharePoint filing of signed copies failed", err);
    return [];
  }
}
