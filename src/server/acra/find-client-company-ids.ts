import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// Maps each UEN that already belongs to a live company in the workspace to that company's id.
// Without companies:read it returns an empty map, so the ACRA page never shows which UENs are clients.
export async function findClientCompanyIds(ctx: Ctx, uens: readonly string[]): Promise<Map<string, string>> {
  if (uens.length === 0 || !(await hasPermission(ctx, "companies", "read"))) return new Map();
  const found = await getScopedDb(ctx).company.findMany({
    where: { uen: { in: [...uens] }, deletedAt: null },
    select: { id: true, uen: true },
  });
  return new Map(found.flatMap((company) => (company.uen ? [[company.uen, company.id] as const] : [])));
}
