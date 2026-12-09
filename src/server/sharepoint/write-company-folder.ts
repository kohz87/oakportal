import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";

// Stores which SharePoint folder is the company's (one per company), with who checked it and when, and the audit entry, in one transaction.
// The same folder cannot belong to two companies.
export async function writeCompanyFolder(
  ctx: Ctx,
  input: { companyId: string; companyName: string; connectorId: string; driveId: string; folder: DriveItem; how: "linked" | "created" },
): Promise<void> {
  const { companyId, companyName, connectorId, driveId, folder, how } = input;
  const data = { connectorId, driveId, folderItemId: folder.id, folderName: folder.name, folderWebUrl: folder.webUrl, lastVerifiedAt: new Date(), verifiedById: ctx.userId };
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.companySharePointFolder.findFirst({ where: { companyId } });
      if (before) await tx.companySharePointFolder.update({ where: { id: before.id }, data });
      else await tx.companySharePointFolder.create({ data: { ...data, workspaceId: ctx.workspaceId, companyId } });
      await writeAudit(tx, ctx, {
        action: "COMPANY_SHAREPOINT_FOLDER_" + (how === "created" ? "CREATED" : "LINKED"),
        resource: "companies",
        resourceId: companyId,
        summary: (how === "created" ? "Created and linked the SharePoint folder " : "Linked the SharePoint folder ") + folder.name + " for " + companyName,
        before: before ? { folderName: before.folderName } : undefined,
        after: { folderName: folder.name },
      });
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw new ConflictError("That SharePoint folder is already linked to another company.");
    throw err;
  }
}
