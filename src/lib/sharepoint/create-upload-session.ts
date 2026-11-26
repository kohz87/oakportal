import { driveItemPath } from "./drive-item-path";
import { GraphError } from "./graph-error";
import { graphRequest } from "./graph-request";

// Opens an upload session for a file path. The returned URL takes the fragments and needs no bearer token.
export async function createUploadSession(token: string, driveId: string, filePath: readonly string[]): Promise<string> {
  const name = filePath[filePath.length - 1];
  if (!name) throw new GraphError(400, "No file name was given.");
  const res = await graphRequest(token, driveItemPath(driveId, filePath, "/createUploadSession"), {
    method: "POST",
    body: { item: { "@microsoft.graph.conflictBehavior": "replace", name } },
  });
  const json = (await res.json()) as { uploadUrl?: unknown };
  if (typeof json.uploadUrl !== "string") throw new GraphError(502, "No upload URL from Microsoft Graph.");
  return json.uploadUrl;
}
