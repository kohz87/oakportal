import type { DriveItem } from "./drive-item-schema";
import { createChildFolder } from "./create-child-folder";
import { getDriveItemByPath } from "./get-drive-item-by-path";
import { GraphError } from "./graph-error";

// Makes every folder of the path that is missing, top down. Returns the last folder.
export async function ensureFolderPath(token: string, driveId: string, segments: readonly string[]): Promise<DriveItem> {
  if (segments.length === 0) throw new GraphError(400, "No folder path was given.");
  let parent: string[] = [];
  let last: DriveItem | null = null;
  for (const segment of segments) {
    const path = [...parent, segment];
    last = (await getDriveItemByPath(token, driveId, path)) ?? (await createChildFolder(token, driveId, parent, segment));
    parent = path;
  }
  if (!last) throw new GraphError(400, "No folder path was given.");
  return last;
}
