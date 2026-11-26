import { getScopedDb } from "@/lib/db/scoped";
import { backupRowFilter } from "./backup-row-filter";
import { modelDelegate } from "./model-delegate";

export async function countModelRows(scoped: ReturnType<typeof getScopedDb>, model: string): Promise<number> {
  return modelDelegate(scoped, model).count({ where: backupRowFilter(model) });
}
