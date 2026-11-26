import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// The company named in ?company= when it is a live company this person may read; otherwise null and the wizard starts blank.
export async function loadPrefillCompany(ctx: Ctx, companyId: string | undefined): Promise<{ id: string; name: string } | null> {
  if (!companyId || !/^[a-z0-9]{1,64}$/i.test(companyId)) return null;
  if (!(await hasPermission(ctx, "companies", "read"))) return null;
  return getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true, name: true } });
}
