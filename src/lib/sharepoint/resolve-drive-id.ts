import { GraphError } from "@/lib/graph/graph-error";
import { graphCollect } from "@/lib/graph/graph-collect";
import { graphJson } from "@/lib/graph/graph-json";
import type { GraphTiming } from "@/lib/graph/graph-timing";

// The ID of the document library the connector files into. Without a Library ID, the site's default library. With one, the site's own list of libraries is
// read and the ID must be in it, so an ID that belongs to another site is refused, even by an app that may read more than one site.
// https://learn.microsoft.com/en-us/graph/api/drive-list (GET /sites/{siteId}/drives; application permissions are supported)
// https://learn.microsoft.com/en-us/graph/api/drive-get (GET /sites/{siteId}/drive)
export async function resolveDriveId(token: string, siteId: string, driveId: string, timing: GraphTiming = {}): Promise<string> {
  const site = "/sites/" + encodeURIComponent(siteId);
  if (driveId === "") {
    const drive = await graphJson<{ id?: string }>(token, site + "/drive?$select=id", timing);
    if (!drive?.id) throw new GraphError(502, "Microsoft Graph gave no library for the site.");
    return drive.id;
  }
  const { items } = await graphCollect<{ id?: string }>(token, site + "/drives?$select=id", timing);
  if (!items.some((drive) => drive.id === driveId)) throw new GraphError(404, "The library is not one of the site's libraries.");
  return driveId;
}
