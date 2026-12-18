import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { escapeLike } from "@/lib/db/escape-like";
import { orderForCompany } from "@/lib/contacts/order-for-company";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

export interface LinkOption {
  id: string;
  name: string;
  // The company's UEN, or the contact's primary email when it has one.
  detail: string | null;
}

export interface LinkOptions {
  companies: LinkOption[];
  contacts: LinkOption[];
}

const LIMIT = 20;
const listLinkOptionsSchema = z.object({ q: z.string().trim().max(100).nullish() });

// Companies and contacts an intake item can be linked to, matched on name (companies also on UEN). Live records only, at most 20 each.
export async function listLinkOptions(ctx: Ctx, input: unknown): Promise<LinkOptions> {
  const { q } = parseOrThrow(listLinkOptionsSchema, input);
  await requirePermission(ctx, "intake", "read");
  const scoped = getScopedDb(ctx);
  const term = q ? q : null;
  const companyRows = await scoped.company.findMany({
    where: {
      deletedAt: null,
      ...(term ? { OR: [{ name: { contains: escapeLike(term), mode: "insensitive" } }, { uen: { contains: escapeLike(term), mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: LIMIT,
    select: { id: true, name: true, uen: true },
  });
  const contactRows = await scoped.contact.findMany({
    where: {
      deletedAt: null,
      ...(term ? { fullName: { contains: escapeLike(term), mode: "insensitive" } } : {}),
    },
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    take: LIMIT,
    select: { id: true, fullName: true },
  });
  const emails = contactRows.length
    ? await scoped.contactDetail.findMany({
        where: { contactId: { in: contactRows.map((row) => row.id) }, detailType: "EMAIL", deletedAt: null },
        orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { id: "asc" }],
        select: { contactId: true, value: true, companyId: true },
      })
    : [];
  const emailByContact = new Map<string, string>();
  const ordered = orderForCompany(emails, null);
  const labelOf = await loadCompanyLabel(ctx, ordered.map((row) => row.companyId));
  for (const row of ordered) {
    if (row.contactId && !emailByContact.has(row.contactId)) emailByContact.set(row.contactId, row.companyId ? row.value + " · " + labelOf(row.companyId) : row.value);
  }
  return {
    companies: companyRows.map((row) => ({ id: row.id, name: row.name, detail: row.uen })),
    contacts: contactRows.map((row) => ({ id: row.id, name: row.fullName, detail: emailByContact.get(row.id) ?? null })),
  };
}
