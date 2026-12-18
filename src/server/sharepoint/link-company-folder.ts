import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clientsFolderLabel } from "@/lib/sharepoint/clients-folder-label";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import { holdsOtherCompanyFolder } from "./holds-other-company-folder";
import { isInOtherCompanyFolder } from "./is-in-other-company-folder";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { isInsideRoot } from "./picker/is-inside-root";
import { itemPathOf } from "./picker/item-path-of";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { linkCompanyFolderSchema } from "./schemas";
import { writeCompanyFolder } from "./write-company-folder";

// Links the company to a folder a person picked. The folder is read again from SharePoint: it must be a folder somewhere inside the clients
// folder (any depth), not that folder itself, not one that holds another company's linked folder, and not one inside another company's, so a made-up ID cannot map a company to
// some other part of the library. A folder that is already another company's is refused when it is saved.
export async function linkCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId, folderItemId } = parseOrThrow(linkCompanyFolderSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  const [folder, clients] = await refuseOnSharePointFailure(() => Promise.all([getDriveItem(access, folderItemId), findClientsFolder(access)]));
  const where = clientsFolderLabel(access.clientsFolder.join("/"));
  if (!folder?.folder) throw new ConflictError("That folder is not available. Choose another.");
  if (clients && folder.id === clients.id) throw new ConflictError("Choose a folder inside " + where + ", not " + where + " itself.");
  const clientsPath = clients ? itemPathOf(clients) : null;
  if (!clients || clientsPath === null || !isInsideRoot(folder, clients, clientsPath)) throw new ConflictError("Choose a folder inside " + where + ".");
  if (await holdsOtherCompanyFolder(ctx, { companyId, connectorId: access.connectorId, driveId: access.driveId, folderWebUrl: folder.webUrl })) {
    throw new ConflictError("That folder holds other companies' folders. Choose this company's own folder.");
  }
  // Judged by the folder above, so the very folder another company has is left to the save, which says it is already linked.
  const above = folder.webUrl.replace(/\/+$/, "").replace(/\/[^/]*$/, "");
  if (await isInOtherCompanyFolder(ctx, { companyId, connectorId: access.connectorId, driveId: access.driveId, folderWebUrl: above })) {
    throw new ConflictError("That folder is inside a folder that belongs to another company. Choose this company's own folder.");
  }
  await writeCompanyFolder(ctx, { companyId, companyName: company.name, connectorId: access.connectorId, driveId: access.driveId, folder, how: "linked" });
}
