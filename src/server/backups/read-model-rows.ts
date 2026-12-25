import { backupRowFilter } from "./backup-row-filter";
import { modelDelegate } from "./model-delegate";

const PAGE_ROWS = 500;

// The next page of one workspace model's rows, in id order, as the scoped client (or the transaction client of one) returns them.
// Call again with the last id until a page comes back empty.
export async function readModelRows(scoped: unknown, model: string, afterId: string | null): Promise<Record<string, unknown>[]> {
  const where = { ...backupRowFilter(model), ...(afterId === null ? {} : { id: { gt: afterId } }) };
  return modelDelegate(scoped, model).findMany({ where, orderBy: { id: "asc" }, take: PAGE_ROWS });
}
