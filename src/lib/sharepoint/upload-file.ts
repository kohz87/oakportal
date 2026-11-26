import type { DriveItem } from "./drive-item-schema";
import { getGraphToken } from "./get-graph-token";
import { SMALL_UPLOAD_MAX_BYTES } from "./graph-constants";
import { joinDrivePath } from "./join-drive-path";
import { resolveDriveId } from "./resolve-drive-id";
import type { SharePointSettings } from "./sharepoint-settings";
import { uploadLargeFile } from "./upload-large-file";
import { uploadSmallFile } from "./upload-small-file";

export interface UploadFileInput {
  /** Folder segments, for example ["Clients", "Kopi Lane Holdings"]. */
  folder: readonly string[];
  fileName: string;
  bytes: Uint8Array;
  fragmentBytes?: number;
}

// Uploads a file: one PUT up to 4 MiB, an upload session above that. Names are sanitised first.
export async function uploadFile(settings: SharePointSettings, input: UploadFileInput): Promise<DriveItem> {
  if (input.bytes.byteLength === 0) throw new RangeError("An empty file cannot be uploaded.");
  const token = await getGraphToken(settings);
  const driveId = await resolveDriveId(token, settings);
  const filePath = joinDrivePath(input.folder, input.fileName);
  if (input.bytes.byteLength <= SMALL_UPLOAD_MAX_BYTES) {
    return uploadSmallFile(token, driveId, filePath, input.bytes);
  }
  return uploadLargeFile(token, driveId, filePath, input.bytes, input.fragmentBytes);
}
