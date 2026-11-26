import type { MigrationContext } from "../../migrate/context/types";
import { migratedId } from "../../migrate/transform/storage-id";
import { modelFinder } from "../target/model-finder";

// The target id of a parent row in this workspace, or null when it is not there. A source id is tried first, then the
// per-workspace id a shared row gets (globalIdRule). Looked up in the database and cached for the run.
export async function resolveParentId(ctx: MigrationContext, model: string, sourceId: string): Promise<string | null> {
  const key = model + ":" + sourceId;
  if (ctx.parentCache.has(key)) return ctx.parentCache.get(key) ?? null;
  const finder = modelFinder(ctx.target, model);
  let found: string | null = null;
  for (const candidate of [sourceId, migratedId(ctx.workspaceId, "global:" + sourceId)]) {
    const row = await finder.findFirst({ where: { id: candidate } });
    if (row && (row.workspaceId === undefined || row.workspaceId === ctx.workspaceId)) {
      found = String(row.id);
      break;
    }
  }
  ctx.parentCache.set(key, found);
  return found;
}
