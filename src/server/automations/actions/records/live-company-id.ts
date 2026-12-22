import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The id of the company when it is live (not in the recycle bin), else null.
export async function liveCompanyId(ctx: Ctx, companyId: string): Promise<string | null> {
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  return company?.id ?? null;
}
