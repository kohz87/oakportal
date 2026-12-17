import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { Party } from "@/lib/templates/party/party-types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildContactWhere } from "@/server/contacts/build-contact-where";

const SEARCH_INPUT = z.object({ search: z.string().trim().min(2, "Type at least 2 characters to search.").max(120) });

// At least 2 characters. Live contacts whose name, corporate name, e-mail or phone matches the search, in name order, 20 at most. An ID number never matches
// here (the list must not be a way to look a number up). Needs contacts:read.
export async function searchPartyContacts(ctx: Ctx, input: unknown): Promise<Party[]> {
  await requirePermission(ctx, "contacts", "read");
  const { search } = parseOrThrow(SEARCH_INPUT, input);
  const db = getScopedDb(ctx);
  const rows = await db.contact.findMany({
    where: await buildContactWhere(ctx, { search }),
    orderBy: { fullName: "asc" },
    take: 20,
    select: { id: true, fullName: true, contactType: true },
  });
  const ids = rows.map((row) => row.id);
  // Told apart by e-mail, else by a company they belong to. Loaded on their own: the scoped client refuses relation selects.
  const [emails, links] = await Promise.all([
    db.contactDetail.findMany({ where: { contactId: { in: ids }, detailType: "EMAIL", deletedAt: null }, orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }], select: { contactId: true, value: true } }),
    db.companyContact.findMany({ where: { contactId: { in: ids }, deletedAt: null }, orderBy: { companyId: "asc" }, select: { contactId: true, companyId: true } }),
  ]);
  const companies = await db.company.findMany({ where: { id: { in: links.map((link) => link.companyId) }, deletedAt: null }, select: { id: true, name: true } });
  return rows.map((row) => {
    const linked = links.filter((link) => link.contactId === row.id);
    const detail = emails.find((item) => item.contactId === row.id)?.value ?? companies.find((company) => linked.some((link) => link.companyId === company.id))?.name;
    return { key: "contact:" + row.id, name: row.fullName, roles: [], sources: ["contacts"], corporate: row.contactType === "CORPORATE", ...(detail ? { detail } : {}) };
  });
}
