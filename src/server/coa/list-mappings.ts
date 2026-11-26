import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { toMappingDto, type MappingDto } from "./to-mapping-dto";

// Accounting-system mappings, grouped by the page into the company and account they belong to.
export async function listMappings(ctx: Ctx): Promise<MappingDto[]> {
  await requirePermission(ctx, "coa", "read");
  const rows = await getScopedDb(ctx).chartOfAccountsMapping.findMany({
    orderBy: [{ provider: "asc" }, { createdAt: "asc" }],
    take: 1000,
  });
  return rows.map(toMappingDto);
}
