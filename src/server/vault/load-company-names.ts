import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Company names for the given ids (live companies only), keyed by id.
export async function loadCompanyNames(ctx: Ctx, companyIds: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(companyIds)];
  if (unique.length === 0) return new Map();
  const found = await getScopedDb(ctx).company.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(found.map((row) => [row.id, row.name]));
}
