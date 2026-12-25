import { orderForCompany } from "@/lib/contacts/order-for-company";
import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { z } from "zod";

export const LINK_CONTACT_LIMIT = 20;

const searchSchema = z.object({ query: z.string().trim().max(100) });

// Live contacts whose name or email matches the text, at most 20, for linking a response or an intake item to a contact. Needs contacts:read; an empty text
// finds nothing. The email shown is the contact's primary general one, else one tied to a company, with that company. The emails are read on their own:
// the scoped client refuses a relation in a select.
export async function searchLinkContacts(
  ctx: Ctx,
  input: { query: string },
): Promise<{ id: string; name: string; email: string | null }[]> {
  const data = parseOrThrow(searchSchema, input);
  await requirePermission(ctx, "contacts", "read");
  if (data.query.length === 0) return [];
  const scoped = getScopedDb(ctx);
  const contains = { contains: escapeLike(data.query), mode: "insensitive" as const };
  const rows = await scoped.contact.findMany({
    where: { deletedAt: null, OR: [{ fullName: contains }, { contactDetails: { some: { detailType: "EMAIL", deletedAt: null, value: contains } } }] },
    select: { id: true, fullName: true },
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    take: LINK_CONTACT_LIMIT,
  });
  if (rows.length === 0) return [];
  const emails = orderForCompany(
    await scoped.contactDetail.findMany({
      where: { contactId: { in: rows.map((row) => row.id) }, detailType: "EMAIL", deletedAt: null },
      orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { id: "asc" }],
      select: { contactId: true, value: true, companyId: true },
    }),
    null,
  );
  const labelOf = await loadCompanyLabel(ctx, emails.map((email) => email.companyId));
  return rows.map((row) => {
    const email = emails.find((one) => one.contactId === row.id);
    return { id: row.id, name: row.fullName, email: email ? email.value + (email.companyId ? " · " + labelOf(email.companyId) : "") : null };
  });
}
