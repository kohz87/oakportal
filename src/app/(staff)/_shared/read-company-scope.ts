import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readShellCookies } from "./read-shell-cookies";

// The company picked in the top bar (op_company cookie), or undefined for all companies. A stale id (company deleted, or
// not in this workspace) or a person who cannot read companies counts as all companies, so a list never goes empty silently.
export async function readCompanyScope(ctx: Ctx): Promise<string | undefined> {
  const { companyId } = await readShellCookies();
  if (!companyId) return undefined;
  try {
    if (!(await hasPermission(ctx, "companies", "read"))) return undefined;
    const found = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    return found?.id;
  } catch {
    return undefined;
  }
}
