import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { PermissionResource } from "@/lib/permissions/resources";
import { hasPermission } from "@/lib/permissions/has-permission";

export interface ScoreStepLink {
  // "companies", "intake", "tasks" or "vault": where the record handed to Score is.
  resource: string;
  // Null when the viewer may not see that record.
  resourceId: string | null;
  queued: boolean;
}

// The Score jobs the given steps of a run made, by link id. Oakportal has no page for one job: it shows on the record that was handed over,
// so that is what the run links to. Reads only.
export async function loadScoreStepLinks(ctx: Ctx, linkIds: readonly string[]): Promise<Map<string, ScoreStepLink>> {
  if (linkIds.length === 0) return new Map();
  const rows = await getScopedDb(ctx).scoreJobLink.findMany({
    where: { id: { in: [...linkIds] } },
    select: { id: true, resource: true, resourceId: true, status: true },
  });
  const links = new Map<string, ScoreStepLink>();
  for (const row of rows) {
    const readable = await hasPermission(ctx, row.resource as PermissionResource, "read");
    links.set(row.id, { resource: row.resource, resourceId: readable ? row.resourceId : null, queued: row.status === "QUEUED" });
  }
  return links;
}
