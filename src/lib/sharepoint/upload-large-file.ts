import { chunkRanges } from "./chunk-ranges";
import type { DriveItem } from "./drive-item-schema";
import { createUploadSession } from "./create-upload-session";
import { DEFAULT_FRAGMENT_BYTES } from "./graph-constants";
import { GraphError } from "./graph-error";
import { parseDriveItem } from "./parse-drive-item";
import { putFragment } from "./put-fragment";

// Uploads a file through an upload session, fragment by fragment in order. 202 means more is expected;
// the last fragment must answer 200 or 201 with the new item.
export async function uploadLargeFile(
  token: string,
  driveId: string,
  filePath: readonly string[],
  bytes: Uint8Array,
  fragmentBytes: number = DEFAULT_FRAGMENT_BYTES,
): Promise<DriveItem> {
  const ranges = chunkRanges(bytes.byteLength, fragmentBytes);
  const uploadUrl = await createUploadSession(token, driveId, filePath);
  for (let index = 0; index < ranges.length; index += 1) {
    const range = ranges[index]!;
    const res = await putFragment(uploadUrl, bytes.subarray(range.start, range.end + 1), range, bytes.byteLength);
    const isLast = index === ranges.length - 1;
    if (isLast) {
      if (res.status !== 200 && res.status !== 201) throw new GraphError(res.status, "The upload did not finish.");
      return parseDriveItem(await res.json());
    }
    if (res.status !== 202) throw new GraphError(res.status, "An upload fragment was not accepted.");
  }
  throw new GraphError(500, "The upload had no fragments.");
}
