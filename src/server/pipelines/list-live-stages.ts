import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type LiveStage = { id: string; name: string; actionType: string };

// The stages (id, name, action) of several pipeline versions in one query, in stage order, keyed by version id.
export async function listLiveStages(ctx: Ctx, versionIds: readonly string[]): Promise<Map<string, LiveStage[]>> {
  await requirePermission(ctx, "pipelines", "read");
  const byVersion = new Map<string, LiveStage[]>();
  if (versionIds.length === 0) return byVersion;
  const rows = await getScopedDb(ctx).taskPipelineStage.findMany({
    where: { versionId: { in: [...versionIds] } },
    orderBy: { position: "asc" },
    select: { id: true, versionId: true, name: true, actionType: true },
  });
  for (const row of rows) byVersion.set(row.versionId, [...(byVersion.get(row.versionId) ?? []), { id: row.id, name: row.name, actionType: row.actionType }]);
  return byVersion;
}
