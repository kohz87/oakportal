import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type CompanyOption = { id: string; name: string };

// Companies to pick from when an account or a mapping belongs to one company.
export async function listCompanyOptions(ctx: Ctx): Promise<CompanyOption[]> {
  await requirePermission(ctx, "coa", "read");
  return getScopedDb(ctx).company.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
    take: 500,
  });
}
