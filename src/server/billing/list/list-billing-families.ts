import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The service family names that have client services, for the billing family filter. Needs billing:read.
export async function listBillingFamilies(ctx: Ctx): Promise<string[]> {
  await requirePermission(ctx, "billing", "read");
  const db = getScopedDb(ctx);
  const rows = await db.clientService.findMany({
    where: { deletedAt: null },
    select: { familyName: true },
    distinct: ["familyName"],
    orderBy: { familyName: "asc" },
  });
  return rows.map((row) => row.familyName);
}
