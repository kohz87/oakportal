import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clientsFolderLabel } from "@/lib/sharepoint/clients-folder-label";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { findClientsFolder } from "../clients-folder";
import { openSharePointOrRefuse } from "../open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { FolderNotLinkedError } from "./folder-not-linked-error";
import { isInsideRoot } from "./is-inside-root";
import { itemPathOf } from "./item-path-of";
import type { PickerRoot } from "./picker-root";

// The folders the envelope wizard may browse, worked out here and never taken from the browser. The top is the clients folder, and a company's
// envelope starts in its linked folder. A linked folder that is not inside the clients folder is its own top, so nothing around it is opened.
// An ad hoc envelope (no company) starts at the clients folder. A company with no linked folder is sent to link one first.
export async function loadPickerRoot(ctx: Ctx, companyId: string | null): Promise<PickerRoot> {
  await requirePermission(ctx, "esigning", "update");
  const access = await openSharePointOrRefuse(ctx);
  const missing = "There is no " + clientsFolderLabel(access.clientsFolder.join("/")) + " folder in SharePoint yet.";
  let linked: DriveItem | null = null;
  if (companyId) {
    const mapped = await getScopedDb(ctx).companySharePointFolder.findFirst({ where: { companyId, connectorId: access.connectorId, driveId: access.driveId } });
    if (!mapped) throw new FolderNotLinkedError("This company has no SharePoint folder linked. Link one on the company's Documents tab.");
    linked = await refuseOnSharePointFailure(() => getDriveItem(access, mapped.folderItemId));
    if (!linked?.folder) throw new ConflictError("The company's SharePoint folder is no longer there. Check it on the company's Documents tab.");
  }
  const clients = await refuseOnSharePointFailure(() => findClientsFolder(access));
  const clientsPath = clients ? itemPathOf(clients) : null;
  const inClients = linked && clients && clientsPath !== null && isInsideRoot(linked, clients, clientsPath);
  const root = linked && !inClients ? linked : clients;
  if (!root) throw new ConflictError(missing);
  const rootPath = itemPathOf(root);
  if (rootPath === null) throw new ConflictError("SharePoint did not say where the folder is.");
  return { access, root, rootPath, start: linked ?? root };
}
