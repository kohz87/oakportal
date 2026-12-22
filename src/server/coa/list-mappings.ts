import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { toMappingDto, type MappingDto } from "./to-mapping-dto";

export const MAPPINGS_LIST_LIMIT = 5000;

// Accounting-system mappings (up to MAPPINGS_LIST_LIMIT), which the page sorts and cuts into pages. cut says whether any were left out.
export async function listMappings(ctx: Ctx): Promise<{ mappings: MappingDto[]; cut: boolean }> {
  await requirePermission(ctx, "coa", "read");
  const rows = await getScopedDb(ctx).chartOfAccountsMapping.findMany({
    orderBy: [{ provider: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    // One more than is listed, to know whether any are left out.
    take: MAPPINGS_LIST_LIMIT + 1,
  });
  return { mappings: rows.slice(0, MAPPINGS_LIST_LIMIT).map(toMappingDto), cut: rows.length > MAPPINGS_LIST_LIMIT };
}
