import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCompanyOptions } from "@/server/companies/list-company-options";

// listCompanyOptions looks up at most this many ids per call.
export const COMPANY_NAME_CHUNK = 200;

// Names for the companies a page already lists, however many (the ids are looked up in chunks), so labels do not depend on
// any picker list. An empty map when the person may not read companies.
export async function loadCompanyNames(ctx: Ctx, ids: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  try {
    const names = new Map<string, string>();
    for (let start = 0; start < unique.length; start += COMPANY_NAME_CHUNK) {
      const chunk = unique.slice(start, start + COMPANY_NAME_CHUNK);
      const rows = await listCompanyOptions(ctx, { includeIds: chunk, limit: 1 });
      for (const row of rows) if (chunk.includes(row.value)) names.set(row.value, row.label);
    }
    return names;
  } catch (err) {
    if (err instanceof PermissionError) return new Map();
    throw err;
  }
}
