import type { DriveItem } from "./drive-item-schema";
import { driveItemPath } from "./drive-item-path";
import { getDriveItemByPath } from "./get-drive-item-by-path";
import { GraphError } from "./graph-error";
import { graphRequest } from "./graph-request";
import { parseDriveItem } from "./parse-drive-item";

// Creates a folder under parentSegments. When it already exists (409), returns the existing folder.
export async function createChildFolder(
  token: string,
  driveId: string,
  parentSegments: readonly string[],
  name: string,
): Promise<DriveItem> {
  const res = await graphRequest(token, driveItemPath(driveId, parentSegments, "/children"), {
    method: "POST",
    body: { name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" },
    allowStatus: [409],
  });
  if (res.status === 409) {
    const existing = await getDriveItemByPath(token, driveId, [...parentSegments, name]);
    if (existing) return existing;
    throw new GraphError(409, "A folder with this name already exists.");
  }
  return parseDriveItem(await res.json());
}
