import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { COMPANY_ID_PATTERN } from "@/lib/validation/company-id-pattern";

// The company named in ?company= when it is a live company this person may read; otherwise null and the wizard starts blank.
export async function loadPrefillCompany(ctx: Ctx, companyId: string | undefined): Promise<{ id: string; name: string } | null> {
  if (!companyId || !COMPANY_ID_PATTERN.test(companyId)) return null;
  if (!(await hasPermission(ctx, "companies", "read"))) return null;
  return getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true, name: true } });
}
