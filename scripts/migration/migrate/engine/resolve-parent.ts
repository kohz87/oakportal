import type { MigrationContext } from "../context/types";
import { delegateFor } from "./delegate-for";

export type ParentResult = { kind: "found"; id: string } | { kind: "missing" } | { kind: "out-of-scope" };

// Finds the target id of a parent row. A parent copied in this run wins; a parent the run does not cover is looked
// up in the workspace (so a --only run keeps links to earlier runs); otherwise the row is missing.
export async function resolveParent(ctx: MigrationContext, model: string, sourceId: string): Promise<ParentResult> {
  const copied = ctx.copied.get(model)?.get(sourceId);
  if (copied !== undefined) return { kind: "found", id: copied };
  if (!ctx.scope.has(model)) return { kind: "out-of-scope" };
  // Users are global: one carried over for another workspace is not this workspace's person. When this run copied the users,
  // only those count (the verification applies the same rule); a run without the identity module looks them up in the install.
  if (model === "User" && ctx.copied.has("User")) return { kind: "missing" };

  const cacheKey = model + ":" + sourceId;
  if (!ctx.parentCache.has(cacheKey)) {
    const delegate = delegateFor(ctx, model);
    // User is global and has no workspaceId; every other copied model is workspace-scoped.
    const scoped = model !== "User";
    const row = await delegate.findFirst({ where: { id: sourceId }, select: scoped ? { id: true, workspaceId: true } : { id: true } });
    const ok = row !== null && (row.workspaceId === undefined || row.workspaceId === ctx.workspaceId);
    ctx.parentCache.set(cacheKey, ok ? String(row?.id) : null);
  }
  const id = ctx.parentCache.get(cacheKey);
  return id ? { kind: "found", id } : { kind: "missing" };
}
