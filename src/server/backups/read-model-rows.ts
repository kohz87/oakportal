import { backupRowFilter } from "./backup-row-filter";
import { modelDelegate } from "./model-delegate";

// Every row of one workspace model, as the scoped client (or the transaction client of one) returns it.
export async function readModelRows(scoped: unknown, model: string): Promise<unknown[]> {
  return modelDelegate(scoped, model).findMany({ where: backupRowFilter(model) });
}
