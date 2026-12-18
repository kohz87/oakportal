import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// What to call the company a contact detail is tied to, beside an email or phone shown from it. Without companies read, or for a company
// that is gone, it is "one company".
export async function loadCompanyLabel(ctx: Ctx, companyIds: readonly (string | null | undefined)[]): Promise<(companyId: string) => string> {
  const ids = [...new Set(companyIds.flatMap((id) => (id ? [id] : [])))];
  const companies =
    ids.length > 0 && (await hasPermission(ctx, "companies", "read"))
      ? await getScopedDb(ctx).company.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } })
      : [];
  const names = new Map(companies.map((company) => [company.id, shortCompanyName(company.name)]));
  return (companyId) => names.get(companyId) ?? "one company";
}
