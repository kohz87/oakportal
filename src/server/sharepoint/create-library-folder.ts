import { endSentence } from "@/lib/labels/end-sentence";
import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { createChildFolder } from "@/lib/sharepoint/create-child-folder";
import { findChildItem } from "@/lib/sharepoint/find-child-item";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { newFolderNameProblem } from "@/lib/sharepoint/new-folder-name-problem";
import { internalId } from "@/lib/validation/internal-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import { isInOtherCompanyFolder } from "./is-in-other-company-folder";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { isInsideRoot } from "./picker/is-inside-root";
import { itemPathOf } from "./picker/item-path-of";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { writeCompanyFolder } from "./write-company-folder";

const createSchema = z.object({
  companyId: z.string().trim().min(1).max(100),
  parentItemId: internalId(512),
  name: z.string().max(255),
});

// Makes a new folder with the typed name inside the folder being browsed (inside the clients folder, or the clients folder itself) and links the
// company to it. A name that is already there is refused, not reused; a name SharePoint would change is refused, not renamed.
export async function createLibraryFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId, parentItemId, name } = parseOrThrow(createSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const problem = newFolderNameProblem(name);
  if (problem) throw new ConflictError(problem);
  const folderName = name.trim();
  const access = await openSharePointOrRefuse(ctx);
  const folder = await refuseOnSharePointFailure(async () => {
    const clients = await findClientsFolder(access);
    const clientsPath = clients ? itemPathOf(clients) : null;
    if (!clients || clientsPath === null) throw new ConflictError("There is no " + access.clientsFolder.join(" › ") + " folder in SharePoint yet.");
    const parent = await getDriveItem(access, parentItemId);
    if (!parent?.folder || !(parent.id === clients.id || isInsideRoot(parent, clients, clientsPath))) {
      throw new ConflictError("That folder is not available. Choose another.");
    }
    if (await isInOtherCompanyFolder(ctx, { companyId, connectorId: access.connectorId, driveId: access.driveId, folderWebUrl: parent.webUrl })) {
      throw new ConflictError(endSentence("This folder belongs to another company, so a folder cannot be made here for " + company.name));
    }
    const taken = "There is already a folder or file named " + folderName + " here. Link the folder from the list, or use another name.";
    if (await findChildItem(access, parent.id, folderName)) throw new ConflictError(taken);
    // Someone else may make it between the look and the create: that folder is theirs, so it is refused here too.
    return createChildFolder(access, parent.id, folderName, () => {
      throw new ConflictError(taken);
    });
  });
  await writeCompanyFolder(ctx, { companyId, companyName: company.name, connectorId: access.connectorId, driveId: access.driveId, folder, how: "created" });
}
