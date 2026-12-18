import { graphJson } from "@/lib/graph/graph-json";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { driveItemsPath } from "./drive-items-path";
import { findChildItem } from "./find-child-item";
import { SharePointNeedsPerson } from "./sharepoint-needs-person";

// Creates a folder under a parent, or returns the one that is already there. conflictBehavior "fail" never renames, so a name clash (409)
// means somebody made the folder first: the existing one is read and used, and onClash is told.
// https://learn.microsoft.com/en-us/graph/api/driveitem-post-children (the annotation sits in the body, as in the page's example)
export async function createChildFolder(access: DriveAccess, parentId: string, name: string, onClash?: () => void): Promise<DriveItem> {
  const created = await graphJson<DriveItem>(access.token, driveItemsPath(access.driveId, parentId) + "/children", {
    ...access.timing,
    method: "POST",
    body: { name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" },
    allowStatus: [409],
  });
  if (created?.id) return created;
  const existing = await findChildItem(access, parentId, name);
  if (!existing?.folder) throw new SharePointNeedsPerson("The folder " + name + " could not be created, and no folder of that name was found.");
  onClash?.();
  return existing;
}
