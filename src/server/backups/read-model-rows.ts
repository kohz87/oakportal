import { getScopedDb } from "@/lib/db/scoped";
import { backupRowFilter } from "./backup-row-filter";
import { modelDelegate } from "./model-delegate";

// Every row of one workspace model, as the scoped client returns it.
export async function readModelRows(scoped: ReturnType<typeof getScopedDb>, model: string): Promise<unknown[]> {
  return modelDelegate(scoped, model).findMany({ where: backupRowFilter(model) });
}
