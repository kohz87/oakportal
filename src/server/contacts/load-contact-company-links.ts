import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

export interface ContactCompanyLink {
  id: string;
  name: string;
}

// Active company links for a batch of contacts, keyed by contact id. Company names are only read when the
// caller may read companies; without that permission every contact gets an empty list.
export async function loadContactCompanyLinks(ctx: Ctx, contactIds: string[]): Promise<Map<string, ContactCompanyLink[]>> {
  const result = new Map<string, ContactCompanyLink[]>();
  if (contactIds.length === 0 || !(await hasPermission(ctx, "companies", "read"))) return result;
  const db = getScopedDb(ctx);
  const links = await db.companyContact.findMany({
    where: { contactId: { in: contactIds }, deletedAt: null },
    select: { contactId: true, companyId: true },
  });
  const companyIds = [...new Set(links.map((link) => link.companyId))];
  if (companyIds.length === 0) return result;
  const companies = await db.company.findMany({
    where: { id: { in: companyIds }, deletedAt: null },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  const byId = new Map(companies.map((company) => [company.id, company] as const));
  for (const link of links) {
    const company = byId.get(link.companyId);
    if (!company || !link.contactId) continue;
    const list = result.get(link.contactId) ?? [];
    if (!list.some((item) => item.id === company.id)) list.push({ id: company.id, name: company.name });
    result.set(link.contactId, list);
  }
  for (const list of result.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}
