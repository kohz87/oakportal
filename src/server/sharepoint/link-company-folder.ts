import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { linkCompanyFolderSchema } from "./schemas";
import { writeCompanyFolder } from "./write-company-folder";

// Links the company to a folder a person picked under Clients. The folder is read again from SharePoint: it must exist, be a folder and sit
// directly under Clients, so a made-up ID cannot map a company to some other part of the library.
export async function linkCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId, folderItemId } = parseOrThrow(linkCompanyFolderSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  const [folder, clients] = await refuseOnSharePointFailure(() => Promise.all([getDriveItem(access, folderItemId), findClientsFolder(access)]));
  if (!folder?.folder || !clients || folder.parentReference?.id !== clients.id) {
    throw new ConflictError("Choose a folder directly under Clients.");
  }
  await writeCompanyFolder(ctx, { companyId, companyName: company.name, connectorId: access.connectorId, driveId: access.driveId, folder, how: "linked" });
}
