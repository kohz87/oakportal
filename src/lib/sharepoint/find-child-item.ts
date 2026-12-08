import { graphJson } from "@/lib/graph/graph-json";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { driveItemsPath } from "./drive-items-path";
import { ITEM_SELECT } from "./sharepoint-constants";

// The item with this name directly under a folder, or null. Addressed by the parent's ID and the name, so the name needs no path rules.
// https://learn.microsoft.com/en-us/graph/api/driveitem-get
export async function findChildItem(access: DriveAccess, parentId: string, name: string): Promise<DriveItem | null> {
  const path = driveItemsPath(access.driveId, parentId) + ":/" + encodeURIComponent(name) + "?$select=" + ITEM_SELECT;
  const item = await graphJson<DriveItem>(access.token, path, { ...access.timing, allowStatus: [404] });
  return item?.id ? item : null;
}
