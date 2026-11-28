import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { VAULT_COMPANY_OPTION_CAP } from "./option-cap";

// Live companies for the company pickers of the vault (upload and document details), alphabetical, up to
// VAULT_COMPANY_OPTION_CAP. includeIds are always added (the company already chosen), so a pick past the cap still shows.
export async function listVaultCompanyOptions(ctx: Ctx, options: { includeIds?: string[] } = {}): Promise<{ id: string; name: string }[]> {
  await requirePermission(ctx, "vault", "read");
  const scoped = getScopedDb(ctx);
  const select = { id: true, name: true } as const;
  const rows = await scoped.company.findMany({
    where: { deletedAt: null },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: VAULT_COMPANY_OPTION_CAP,
    select,
  });
  const missing = (options.includeIds ?? []).filter((id) => id && !rows.some((row) => row.id === id));
  if (missing.length === 0) return rows;
  const extra = await scoped.company.findMany({ where: { deletedAt: null, id: { in: missing } }, orderBy: [{ name: "asc" }, { id: "asc" }], select });
  return [...rows, ...extra];
}
