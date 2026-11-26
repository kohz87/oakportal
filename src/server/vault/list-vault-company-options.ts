import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Live companies for the company pickers of the vault (upload and document details).
export async function listVaultCompanyOptions(ctx: Ctx): Promise<{ id: string; name: string }[]> {
  await requirePermission(ctx, "vault", "read");
  return getScopedDb(ctx).company.findMany({
    where: { deletedAt: null },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 500,
    select: { id: true, name: true },
  });
}
