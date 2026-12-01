import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// One live company of this workspace, in the shape the Generate wizard lists companies in, or null when there is no such company
// (a wrong or removed ID in the link). Needs permission to read companies.
export async function findGenerationCompany(ctx: Ctx, companyId: string): Promise<{ id: string; name: string; uen: string } | null> {
  await requirePermission(ctx, "companies", "read");
  return getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true, name: true, uen: true } });
}
