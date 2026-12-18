import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import { slicePage } from "@/lib/paging/slice-page";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { listChildItems } from "@/lib/sharepoint/list-child-items";
import { internalId } from "@/lib/validation/internal-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import { loadFolderTrail } from "./load-folder-trail";
import type { LibraryListing } from "./library-folder-types";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { isInsideRoot } from "./picker/is-inside-root";
import { itemPathOf } from "./picker/item-path-of";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";

const browseSchema = z.object({
  companyId: z.string().trim().min(1).max(100),
  folderItemId: internalId(512).optional(),
  page: z.number().int().min(1).max(1000).default(1),
  // False on a page change: the browser already has the path, and reading it again is slow. The trail then comes back empty.
  withTrail: z.boolean().default(true),
});

// The folders in one folder of the company's SharePoint library, for choosing one to link. Browsing starts at the parent of the company's linked
// folder, else at the clients folder, and never goes above it: a folder ID outside the clients folder is refused. Only folders are listed. Read only,
// so nothing is audited.
export async function browseLibraryFolders(ctx: Ctx, input: unknown): Promise<LibraryListing> {
  const { companyId, folderItemId, page, withTrail } = parseOrThrow(browseSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  return refuseOnSharePointFailure(async () => {
    const clients = await findClientsFolder(access);
    const clientsPath = clients ? itemPathOf(clients) : null;
    if (!clients || clientsPath === null) throw new ConflictError("There is no " + access.clientsFolder.join(" › ") + " folder in SharePoint yet.");
    const inside = (item: DriveItem) => item.id === clients.id || isInsideRoot(item, clients, clientsPath);
    const linked = await getScopedDb(ctx).companySharePointFolder.findFirst({
      where: { companyId, connectorId: access.connectorId, driveId: access.driveId },
      select: { folderItemId: true },
    });
    let folder: DriveItem;
    if (folderItemId) {
      const chosen = await getDriveItem(access, folderItemId);
      if (!chosen?.folder || !inside(chosen)) throw new ConflictError("That folder is not available. Choose another.");
      folder = chosen;
    } else {
      // A linked folder that is gone, or whose parent is no longer inside the clients folder, starts at the clients folder instead.
      const linkedItem = linked ? await getDriveItem(access, linked.folderItemId) : null;
      const parentId = linkedItem?.folder && inside(linkedItem) ? linkedItem.parentReference?.id : undefined;
      const parent = !parentId ? null : parentId === clients.id ? clients : await getDriveItem(access, parentId);
      folder = parent?.folder && inside(parent) ? parent : clients;
    }
    const children = await listChildItems(access, folder.id);
    const folders = children.items.filter((item) => item.folder).sort((a, b) => a.name.localeCompare(b.name));
    const pageOf = slicePage(folders, page, PICKER_PAGE_SIZE);
    const trail = withTrail ? await loadFolderTrail(access, folder) : [];
    const at = trail.findIndex((crumb) => crumb.id === clients.id);
    return {
      trail: trail.map((crumb, index) => ({ ...crumb, plain: at === -1 ? true : index < at })),
      folder: { id: folder.id, name: folder.name },
      folders: pageOf.rows.map((item) => ({ id: item.id, name: item.name, linkable: item.id !== clients.id, linked: item.id === linked?.folderItemId })),
      total: pageOf.total,
      page: pageOf.page,
      pageSize: pageOf.pageSize,
      truncated: children.truncated,
    };
  });
}
