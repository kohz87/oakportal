import { getGraphToken } from "@/lib/sharepoint/get-graph-token";
import { GraphError } from "@/lib/sharepoint/graph-error";
import { graphRequest } from "@/lib/sharepoint/graph-request";
import type { SharePointSettings } from "@/lib/sharepoint/sharepoint-settings";
import type { ConnectorTestOutcome } from "./connector-test-outcome";

// Gets a token, then reads the site's default library (or the given library) once.
export async function testSharePointConnection(settings: SharePointSettings): Promise<ConnectorTestOutcome> {
  try {
    await getGraphToken(settings);
  } catch {
    return { ok: false, message: "Could not sign in to Microsoft Graph. Check the tenant ID, client ID and client secret." };
  }
  try {
    const path = settings.driveId
      ? "/drives/" + encodeURIComponent(settings.driveId) + "/root"
      : "/sites/" + encodeURIComponent(settings.siteId) + "/drive";
    await graphRequest(await getGraphToken(settings), path);
    return { ok: true, message: "Signed in and reached the document library." };
  } catch (err) {
    if (err instanceof GraphError && err.status === 404) {
      return { ok: false, message: "The site or library was not found. Check the site ID and library ID." };
    }
    return { ok: false, message: "Could not reach the site or library. Check the site ID and the app's permissions." };
  }
}
