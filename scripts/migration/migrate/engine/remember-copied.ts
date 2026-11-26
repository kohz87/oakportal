import type { MigrationContext } from "../context/types";

export function rememberCopied(ctx: MigrationContext, model: string, sourceId: string | null, targetId: string): void {
  if (sourceId === null) return;
  const map = ctx.copied.get(model) ?? new Map<string, string>();
  map.set(sourceId, targetId);
  ctx.copied.set(model, map);
}
