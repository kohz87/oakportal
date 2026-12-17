import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { findClientsFolder } from "../clients-folder";
import { openSharePointOrRefuse } from "../open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { FolderNotLinkedError } from "./folder-not-linked-error";
import { itemPathOf } from "./item-path-of";
import type { PickerRoot } from "./picker-root";

// The folder the envelope wizard may browse, worked out here and never taken from the browser: the company's linked folder, or Clients when the
// envelope has no company (ad hoc). A company with no linked folder is sent to link one first, so a person never browses another client's files by accident.
export async function loadPickerRoot(ctx: Ctx, companyId: string | null): Promise<PickerRoot> {
  await requirePermission(ctx, "esigning", "update");
  const access = await openSharePointOrRefuse(ctx);
  let root;
  if (companyId) {
    const mapped = await getScopedDb(ctx).companySharePointFolder.findFirst({ where: { companyId, connectorId: access.connectorId, driveId: access.driveId } });
    if (!mapped) throw new FolderNotLinkedError("This company has no SharePoint folder linked. Link one on the company's Documents tab.");
    root = await refuseOnSharePointFailure(() => getDriveItem(access, mapped.folderItemId));
    if (!root?.folder) throw new ConflictError("The company's SharePoint folder is no longer there. Check it on the company's Documents tab.");
  } else {
    root = await refuseOnSharePointFailure(() => findClientsFolder(access));
    if (!root) throw new ConflictError("There is no Clients folder in SharePoint yet.");
  }
  const own = itemPathOf(root);
  if (own === null) throw new ConflictError("SharePoint did not say where the folder is.");
  return { access, root, rootPath: own };
}
