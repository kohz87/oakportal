import type { DriveItem } from "./drive-item-schema";
import { buildClientFolderPath } from "./build-client-folder-path";
import { ensureFolderPath } from "./ensure-folder-path";

// Makes Clients/<company>/<subfolders> and returns the innermost folder.
export function ensureClientFolderPath(
  token: string,
  driveId: string,
  companyName: string,
  subfolders: readonly string[] = [],
): Promise<DriveItem> {
  return ensureFolderPath(token, driveId, buildClientFolderPath(companyName, subfolders));
}
