import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { companyFolderRefSchema } from "./schemas";

// Checks the linked folder still exists and refreshes its name and address (it may have been renamed or moved in SharePoint). A folder that is
// gone is reported, not unlinked: a person decides whether to link another.
export async function verifyCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId } = parseOrThrow(companyFolderRefSchema, input);
  await requirePermission(ctx, "companies", "update");
  const scoped = getScopedDb(ctx);
  const row = await scoped.companySharePointFolder.findFirst({ where: { companyId } });
  if (!row) throw new NotFoundError("This company has no linked SharePoint folder.");
  const company = await scoped.company.findFirst({ where: { id: companyId }, select: { name: true } });
  const access = await openSharePointOrRefuse(ctx);
  if (access.connectorId !== row.connectorId) throw new ConflictError("The folder was linked through another connection. Unlink it and link it again.");
  const folder = await refuseOnSharePointFailure(() => getDriveItem(access, row.folderItemId));
  if (!folder?.folder) throw new ConflictError("The folder is no longer in SharePoint. Unlink it and link another.");
  await scoped.$transaction(async (tx) => {
    await tx.companySharePointFolder.update({ where: { id: row.id }, data: { folderName: folder.name, folderWebUrl: folder.webUrl, lastVerifiedAt: new Date(), verifiedById: ctx.userId } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_SHAREPOINT_FOLDER_VERIFIED",
      resource: "companies",
      resourceId: companyId,
      summary: "Checked the SharePoint folder " + folder.name + " for " + (company?.name ?? "the company"),
      before: row.folderName !== folder.name ? { folderName: row.folderName } : undefined,
      after: row.folderName !== folder.name ? { folderName: folder.name } : undefined,
    });
  });
}
