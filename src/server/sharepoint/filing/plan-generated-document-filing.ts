import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { parseRelativeFolderPath } from "@/lib/sharepoint/parse-relative-folder-path";
import { GENERATED_FOLDER_NAME } from "@/lib/sharepoint/sharepoint-constants";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { sha256Hex } from "@/server/vault/sha256-hex";
import { loadSharePointConnector } from "../load-sharepoint-connector";

export interface FinalisedForFiling {
  id: string;
  revision: number;
  companyId: string | null;
  title: string;
  pdfFileId: string;
  routeSnapshot: string | null;
  templateId: string | null;
  templateVersion: number | null;
}

// The filing row to queue for a document being finalised, or null when nothing should be filed: SharePoint off, no company, or the company has no
// linked folder in this connector. Never throws (SharePoint can never stop a document from being finalised). Oakcloud has no rule for generated
// documents in its filing code (its filings are all envelopes), so this follows the signed-copy rules: no company or folder means nothing is filed
// (no Ad hoc folder). The destination is the company's folder › the template's route (the snapshot on the document, else the template's own), else "Generated documents" › the year in Singapore.
// A route that is not usable falls back to the default folder and the row says so (DESTINATION_PATH_INVALID).
export async function planGeneratedDocumentFiling(
  ctx: Ctx,
  doc: FinalisedForFiling,
  pdfBytes: Uint8Array,
  now: Date,
): Promise<Prisma.EsigningSharePointFilingCreateManyInput | null> {
  try {
    if (!doc.companyId) return null;
    const connector = await loadSharePointConnector(ctx);
    if (!connector) return null;
    const db = getScopedDb(ctx);
    const mapped = await db.companySharePointFolder.findFirst({ where: { companyId: doc.companyId, connectorId: connector.id } });
    if (!mapped) return null;
    const company = await db.company.findFirst({ where: { id: doc.companyId }, select: { name: true } });
    // A draft made before routes were copied onto documents has no snapshot: the template's own route is used then.
    const template = doc.routeSnapshot === null && doc.templateId ? await db.documentTemplate.findFirst({ where: { id: doc.templateId }, select: { sharePointRelativeFolderPath: true } }) : null;
    const routeText = doc.routeSnapshot ?? template?.sharePointRelativeFolderPath ?? null;
    const route = parseRelativeFolderPath(routeText);
    const hasRoute = (routeText ?? "").trim() !== "";
    const segments = route ?? [GENERATED_FOLDER_NAME, String(singaporeParts(now).year)];
    return {
      workspaceId: ctx.workspaceId,
      generatedDocumentId: doc.id,
      generatedRevision: doc.revision,
      sourceStoredFileId: doc.pdfFileId,
      companyId: doc.companyId,
      connectorId: connector.id,
      destinationKind: "INTENDED",
      routingReason: route ? "TEMPLATE_ROUTE" : hasRoute ? "DESTINATION_PATH_INVALID" : "NO_TEMPLATE_PATH",
      templateId: doc.templateId,
      templateVersion: doc.templateVersion,
      configVersion: 1,
      companyNameSnapshot: company?.name ?? null,
      documentTitleSnapshot: doc.title,
      intendedCompanyDriveId: mapped.driveId,
      intendedCompanyFolderId: mapped.folderItemId,
      intendedRelativePath: segments.join("/"),
      orphanDriveId: connector.values.driveId,
      orphanFolderItemId: "root",
      sourceSignedHash: sha256Hex(pdfBytes),
      sourceSize: pdfBytes.byteLength,
    };
  } catch (err) {
    logUnexpectedError("Planning the SharePoint filing of a generated document failed", err);
    return null;
  }
}
