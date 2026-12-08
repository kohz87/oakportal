import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { GraphError } from "@/lib/graph/graph-error";
import type { GraphTiming } from "@/lib/graph/graph-timing";
import { graphFailureText } from "./graph-failure-text";
import { loadSharePointConnector } from "./load-sharepoint-connector";
import { openSharePoint, type OpenSharePoint } from "./open-sharepoint";

// For what a person does: the open SharePoint library, or a plain refusal (no site set up, or Microsoft said no).
export async function openSharePointOrRefuse(ctx: Ctx, timing: GraphTiming = {}): Promise<OpenSharePoint> {
  const connector = await loadSharePointConnector(ctx);
  if (!connector) throw new ConflictError("SharePoint is not switched on. An admin enters the site and turns on SharePoint in Setup › Connectors › Microsoft 365.");
  try {
    return await openSharePoint(connector, timing);
  } catch (err) {
    if (err instanceof GraphError) throw new ConflictError(graphFailureText(err));
    throw err;
  }
}
