import { GraphError } from "@/lib/graph/graph-error";
import { deleteUploadSession } from "@/lib/graph/delete-upload-session";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { sendUploadFragments } from "./send-upload-fragments";
import { startUploadSession } from "./start-upload-session";

// A new file made through an upload session, at every size (one fragment for a small file): the session is made with the token, then the fragments go to
// the session address WITHOUT the token. A name clash (409, at the start or at the last fragment) gives null; nothing is replaced. A session that
// disappears (404) starts the upload over once; a session given up on is cancelled, so no half-written file is left behind.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession (the conflict key sits inside "item"; fragments are multiples of 320 KiB)
export async function uploadFileInSession(access: DriveAccess, parentId: string, name: string, bytes: Uint8Array, onProgress?: () => Promise<void>): Promise<DriveItem | null> {
  for (let start = 1; start <= 2; start++) {
    const uploadUrl = await startUploadSession(access, parentId, name);
    if (uploadUrl === null) return null;
    try {
      const outcome = await sendUploadFragments(access, uploadUrl, bytes, onProgress);
      if (outcome.kind === "done") return outcome.item;
      if (outcome.kind === "taken") {
        await deleteUploadSession(uploadUrl, access.timing);
        return null;
      }
    } catch (err) {
      await deleteUploadSession(uploadUrl, access.timing);
      throw err;
    }
  }
  throw new GraphError(502, "The upload session disappeared twice before the file was finished.");
}
