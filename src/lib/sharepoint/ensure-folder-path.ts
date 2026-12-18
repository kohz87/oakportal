import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { createChildFolder } from "./create-child-folder";
import { findChildItem } from "./find-child-item";
import { SharePointNeedsPerson } from "./sharepoint-needs-person";

// The folder at segments under a parent, made as far as it is missing (never renamed, never emptied).
export async function ensureFolderPath(access: DriveAccess, parentId: string, segments: readonly string[], onClash?: () => void): Promise<DriveItem> {
  let current: DriveItem | null = null;
  let parent = parentId;
  for (const segment of segments) {
    const found = await findChildItem(access, parent, segment);
    if (found && !found.folder) throw new SharePointNeedsPerson("There is a file named " + segment + " where a folder is needed.");
    current = found ?? (await createChildFolder(access, parent, segment, onClash));
    parent = current.id;
  }
  if (!current) throw new SharePointNeedsPerson("No folder name was given.");
  return current;
}
