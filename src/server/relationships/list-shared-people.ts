import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type SharedPerson = {
  contactId: string;
  fullName: string;
  companies: { companyId: string; name: string; relationships: string[] }[];
};

// Contacts linked to two or more live companies in this workspace, with the company names.
export async function listSharedPeople(ctx: Ctx): Promise<SharedPerson[]> {
  await requirePermission(ctx, "contacts", "read");
  const scoped = getScopedDb(ctx);
  const links = await scoped.companyContact.findMany({
    where: { deletedAt: null },
    select: { contactId: true, companyId: true, relationship: true },
  });
  const byContact = new Map<string, Map<string, Set<string>>>();
  for (const link of links) {
    const companies = byContact.get(link.contactId) ?? new Map<string, Set<string>>();
    const relationships = companies.get(link.companyId) ?? new Set<string>();
    relationships.add(link.relationship);
    companies.set(link.companyId, relationships);
    byContact.set(link.contactId, companies);
  }
  const shared = [...byContact.entries()].filter(([, companies]) => companies.size >= 2);
  if (shared.length === 0) return [];

  const contacts = await scoped.contact.findMany({
    where: { id: { in: shared.map(([id]) => id) }, deletedAt: null },
    select: { id: true, fullName: true },
  });
  const companyIds = [...new Set(shared.flatMap(([, companies]) => [...companies.keys()]))];
  const companies = await scoped.company.findMany({
    where: { id: { in: companyIds }, deletedAt: null },
    select: { id: true, name: true },
  });
  const nameById = new Map(companies.map((c) => [c.id, c.name]));

  const result: SharedPerson[] = [];
  for (const contact of contacts) {
    const linked = byContact.get(contact.id);
    if (!linked) continue;
    const live = [...linked.entries()]
      .filter(([companyId]) => nameById.has(companyId))
      .map(([companyId, rels]) => ({
        companyId,
        name: nameById.get(companyId) ?? "",
        relationships: [...rels].sort(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (live.length >= 2) result.push({ contactId: contact.id, fullName: contact.fullName, companies: live });
  }
  return result.sort((a, b) => a.fullName.localeCompare(b.fullName));
}
