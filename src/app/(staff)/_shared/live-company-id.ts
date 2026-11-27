import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// The id back when it is a live company in this workspace and the person can read companies; otherwise undefined.
export async function liveCompanyId(ctx: Ctx, companyId: string): Promise<string | undefined> {
  try {
    if (!(await hasPermission(ctx, "companies", "read"))) return undefined;
    const found = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    return found?.id;
  } catch {
    return undefined;
  }
}
