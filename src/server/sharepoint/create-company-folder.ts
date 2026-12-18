import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { ensureFolderPath } from "@/lib/sharepoint/ensure-folder-path";
import { findChildItem } from "@/lib/sharepoint/find-child-item";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { holdsOtherCompanyFolder } from "./holds-other-company-folder";
import { isInOtherCompanyFolder } from "./is-in-other-company-folder";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { companyFolderRefSchema } from "./schemas";
import { writeCompanyFolder } from "./write-company-folder";

// Makes <clients folder> › <company name> (the clients folder too when it is missing) and links the company to it. A folder of that name that is
// already there is used as it is (nothing is renamed or emptied) and recorded as linked, not created.
export async function createCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId } = parseOrThrow(companyFolderRefSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  const name = safeItemName(company.name, "Company");
  const { folder, existed } = await refuseOnSharePointFailure(async () => {
    const clients = await ensureFolderPath(access, "root", access.clientsFolder);
    // Nothing is made (or taken) inside a folder another company is linked to.
    if (await isInOtherCompanyFolder(ctx, { companyId, connectorId: access.connectorId, driveId: access.driveId, folderWebUrl: clients.webUrl })) {
      throw new ConflictError("The clients folder is inside a folder that belongs to another company. Check that company's linked folder first.");
    }
    const found = await findChildItem(access, clients.id, name);
    // Someone else may make it between the look and the create: it is then a folder that was there, not one made here.
    let existed = found?.folder !== undefined;
    const folder = found?.folder ? found : await ensureFolderPath(access, clients.id, [name], () => { existed = true; });
    return { folder, existed };
  });
  if (existed && (await holdsOtherCompanyFolder(ctx, { companyId, connectorId: access.connectorId, driveId: access.driveId, folderWebUrl: folder.webUrl }))) {
    throw new ConflictError("The folder " + name + " holds other companies' folders. Choose this company's own folder.");
  }
  await writeCompanyFolder(ctx, { companyId, companyName: company.name, connectorId: access.connectorId, driveId: access.driveId, folder, how: existed ? "linked" : "created" });
}
