import { GraphError } from "@/lib/graph/graph-error";
import { graphRequest } from "@/lib/graph/graph-request";
import type { DriveAccess } from "./drive-access";
import { driveItemsPath } from "./drive-items-path";

// Opens an upload session for a new file under a folder and gives its upload address, or null when the name is taken (409). conflictBehavior "fail"
// (inside "item") means the session never replaces a file; Graph reports a clash at the last fragment, and this answers the same 409 if it comes first.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession
export async function startUploadSession(access: DriveAccess, parentId: string, name: string): Promise<string | null> {
  const path = driveItemsPath(access.driveId, parentId) + ":/" + encodeURIComponent(name) + ":/createUploadSession";
  const res = await graphRequest(access.token, path, {
    ...access.timing,
    method: "POST",
    body: { item: { "@microsoft.graph.conflictBehavior": "fail" } },
    allowStatus: [409],
  });
  if (res.status === 409) {
    await res.body?.cancel().catch(() => undefined);
    return null;
  }
  const session = JSON.parse(await res.text()) as { uploadUrl?: string };
  if (!session.uploadUrl) throw new GraphError(502, "Microsoft Graph gave no upload address.");
  return session.uploadUrl;
}
