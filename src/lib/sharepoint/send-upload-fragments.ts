import { GraphError } from "@/lib/graph/graph-error";
import { getUploadStatus } from "@/lib/graph/get-upload-status";
import { putUploadFragment } from "@/lib/graph/put-upload-fragment";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { UPLOAD_FRAGMENT_BYTES, UPLOAD_FRAGMENT_TIMEOUT_MS, UPLOAD_MAX_RESUMES } from "./sharepoint-constants";

// How the fragments ended: the file is made; its name was taken (409 at the last fragment); or the session no longer exists (404).
export type FragmentsOutcome = { kind: "done"; item: DriveItem } | { kind: "taken" } | { kind: "gone" };

// Sends the bytes to an upload address in order, WITHOUT a token. After a failure that may only have lost the answer (a timeout, a lost connection, a 5xx, or
// a 416 because the fragment had already arrived) the session is asked what it expects next and the upload goes on from there; a failure that repeats
// without progress ends it. onProgress is awaited before every fragment (a worker renews its lease there; if it throws, the upload stops).
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession (resume with GET on the uploadUrl; 416 for a fragment already received; 404 means start over)
export async function sendUploadFragments(access: DriveAccess, uploadUrl: string, bytes: Uint8Array, onProgress?: () => Promise<void>): Promise<FragmentsOutcome> {
  const options = { ...access.timing, timeoutMs: UPLOAD_FRAGMENT_TIMEOUT_MS };
  const total = bytes.byteLength;
  let offset = 0;
  let failures = 0;
  for (;;) {
    const end = Math.min(offset + UPLOAD_FRAGMENT_BYTES, total);
    await onProgress?.();
    try {
      const result = await putUploadFragment(uploadUrl, { bytes: bytes.subarray(offset, end), start: offset, total }, options);
      if (result.status === 200 || result.status === 201) {
        const item = result.json as DriveItem | null;
        if (!item?.id) throw new GraphError(502, "Microsoft Graph gave no item for the finished upload.");
        return { kind: "done", item };
      }
      offset = end;
      failures = 0;
    } catch (err) {
      if (err instanceof GraphError) {
        if (err.status === 409) return { kind: "taken" };
        if (err.status === 404) return { kind: "gone" };
        if (err.status !== 416 && err.status !== 408 && err.status !== 429 && err.status < 500) throw err;
      }
      if (++failures > UPLOAD_MAX_RESUMES) throw err;
      const status = await getUploadStatus(uploadUrl, options);
      if (!status) return { kind: "gone" };
      if (status.nextStart >= total) throw new GraphError(502, "Microsoft Graph says every byte arrived, but gave no file.");
      offset = status.nextStart;
    }
  }
}
