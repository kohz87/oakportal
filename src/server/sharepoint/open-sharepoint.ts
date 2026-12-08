import { getGraphToken } from "@/lib/graph/get-graph-token";
import type { GraphTiming } from "@/lib/graph/graph-timing";
import { resolveDriveId } from "@/lib/sharepoint/resolve-drive-id";
import type { DriveAccess } from "@/lib/sharepoint/drive-access";
import type { SharePointConnector } from "./load-sharepoint-connector";

export interface OpenSharePoint extends DriveAccess {
  connectorId: string;
  clientId: string;
}

// A token for the connector's app registration and the ID of its library. Throws a GraphError when Microsoft refuses.
export async function openSharePoint(connector: SharePointConnector, timing: GraphTiming = {}): Promise<OpenSharePoint> {
  const { tenantId, clientId, clientSecret, siteId, driveId } = connector.values;
  const token = await getGraphToken({ tenantId, clientId, clientSecret }, timing.now?.() ?? Date.now(), timing.timeoutMs);
  return { connectorId: connector.id, clientId, token, driveId: await resolveDriveId(token, siteId, driveId, timing), timing };
}
