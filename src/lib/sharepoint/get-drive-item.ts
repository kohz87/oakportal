import { graphJson } from "@/lib/graph/graph-json";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { driveItemsPath } from "./drive-items-path";
import { ITEM_SELECT } from "./sharepoint-constants";

// One item by its ID, or null when it is gone (404).
export async function getDriveItem(access: DriveAccess, itemId: string): Promise<DriveItem | null> {
  const item = await graphJson<DriveItem>(access.token, driveItemsPath(access.driveId, itemId) + "?$select=" + ITEM_SELECT, { ...access.timing, allowStatus: [404] });
  return item?.id ? item : null;
}
