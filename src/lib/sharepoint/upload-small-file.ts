import type { DriveItem } from "./drive-item-schema";
import { driveItemPath } from "./drive-item-path";
import { SMALL_UPLOAD_MAX_BYTES } from "./graph-constants";
import { graphRequest } from "./graph-request";
import { parseDriveItem } from "./parse-drive-item";

// One simple PUT for a file of at most 4 MiB. A simple PUT replaces a file with the same name.
export async function uploadSmallFile(
  token: string,
  driveId: string,
  filePath: readonly string[],
  bytes: Uint8Array,
): Promise<DriveItem> {
  if (bytes.byteLength > SMALL_UPLOAD_MAX_BYTES) {
    throw new RangeError("Files over 4 MiB use an upload session.");
  }
  const res = await graphRequest(token, driveItemPath(driveId, filePath, "/content"), {
    method: "PUT",
    body: bytes,
    contentType: "application/octet-stream",
  });
  return parseDriveItem(await res.json());
}
