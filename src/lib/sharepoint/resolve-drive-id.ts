import { encodePathSegments } from "./encode-path-segments";
import { GraphError } from "./graph-error";
import { graphRequest } from "./graph-request";
import type { SharePointSettings } from "./sharepoint-settings";

// The drive to use: the configured one, else the site's default document library.
export async function resolveDriveId(token: string, settings: SharePointSettings): Promise<string> {
  if (settings.driveId) return settings.driveId;
  const res = await graphRequest(token, "/sites/" + encodePathSegments([settings.siteId]) + "/drive");
  const json = (await res.json()) as { id?: unknown };
  if (typeof json.id !== "string" || json.id === "") throw new GraphError(502, "No document library was found.");
  return json.id;
}
