import { GraphError } from "@/lib/graph/graph-error";
import { graphJson } from "@/lib/graph/graph-json";
import type { GraphTiming } from "@/lib/graph/graph-timing";

// The ID of the document library the connector files into. With a Library ID set, it is looked up THROUGH the site (so an ID that belongs to another
// site is refused, even by an app that may read more than one); without one, the site's default library.
// https://learn.microsoft.com/en-us/graph/api/drive-get (the page lists application access as unsupported; the connection test reads the same addresses, so a refusal shows there)
export async function resolveDriveId(token: string, siteId: string, driveId: string, timing: GraphTiming = {}): Promise<string> {
  const site = "/sites/" + encodeURIComponent(siteId);
  const path = driveId === "" ? site + "/drive?$select=id" : site + "/drives/" + encodeURIComponent(driveId) + "?$select=id";
  const drive = await graphJson<{ id?: string }>(token, path, timing);
  if (!drive?.id) throw new GraphError(502, "Microsoft Graph gave no library for the site.");
  return drive.id;
}
