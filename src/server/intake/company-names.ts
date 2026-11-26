import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Names of the companies behind a list of proposals. The scoped client does not follow relations, so this is a second query.
export async function loadCompanyNames(ctx: Ctx, companyIds: readonly string[]): Promise<Map<string, string>> {
  const ids = [...new Set(companyIds)];
  if (ids.length === 0) return new Map();
  const rows = await getScopedDb(ctx).company.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  });
  return new Map(rows.map((row) => [row.id, row.name]));
}
