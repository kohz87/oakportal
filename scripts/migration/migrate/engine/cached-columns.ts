import type { MigrationContext } from "../context/types";
import { loadTargetColumns, type TargetColumn } from "./target-columns";

export async function cachedColumns(ctx: MigrationContext, table: string): Promise<Map<string, TargetColumn>> {
  const cached = ctx.columnCache.get(table);
  if (cached) return cached;
  const cols = await loadTargetColumns(ctx.target, table);
  ctx.columnCache.set(table, cols);
  return cols;
}
