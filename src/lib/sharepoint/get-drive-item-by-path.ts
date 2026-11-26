import type { DriveItem } from "./drive-item-schema";
import { driveItemPath } from "./drive-item-path";
import { graphRequest } from "./graph-request";
import { parseDriveItem } from "./parse-drive-item";

// The item at a path in the drive, or null when nothing is there.
export async function getDriveItemByPath(token: string, driveId: string, segments: readonly string[]): Promise<DriveItem | null> {
  const res = await graphRequest(token, driveItemPath(driveId, segments, ""), { allowStatus: [404] });
  if (res.status === 404) return null;
  return parseDriveItem(await res.json());
}
