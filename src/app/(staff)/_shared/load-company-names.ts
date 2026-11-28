import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCompanyOptions } from "@/server/companies/list-company-options";

// Names for the companies a page already lists (up to 200 ids), so labels do not depend on any picker list. An empty map
// when the person may not read companies.
export async function loadCompanyNames(ctx: Ctx, ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  try {
    const rows = await listCompanyOptions(ctx, { includeIds: ids, limit: 1 });
    return new Map(rows.filter((row) => ids.includes(row.value)).map((row) => [row.value, row.label] as const));
  } catch (err) {
    if (err instanceof PermissionError) return new Map();
    throw err;
  }
}
