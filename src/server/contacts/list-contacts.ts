import type { Ctx } from "@/lib/ctx/types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { pickPrimaryDetails } from "@/server/companies/pick-primary-details";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { sortRows } from "@/lib/sort/sort-rows";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { buildContactWhere } from "./build-contact-where";
import { loadContactCompanyLinks } from "./load-contact-company-links";
import { CONTACT_LIST_SELECT } from "./contact-list-select";
import { contactSortValue } from "./contact-sort-value";
import { listContactsSchema } from "./schemas";
import { orderForCompany } from "@/lib/contacts/order-for-company";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

// Lists live contacts. Search matches full name, corporate name, email or phone. Only when the caller sets options.matchIdNumber (default false; the Contacts page does, the palette never) does it also match an exact ID number (on the keyed hash, never decrypted; never for agents, so an agent cannot confirm whether a number belongs to a client).
// Each row carries the nationality and the active company links (id, name); names need companies:read.
// The mask comes from the stored prefix and last four characters; nothing is decrypted and no plain number is returned.
export async function listContacts(ctx: Ctx, input: unknown, options: { matchIdNumber?: boolean } = {}) {
  await requirePermission(ctx, "contacts", "read");
  const { search, contactType, companyId, limit = 50, page = 1, sort } = parseOrThrow(listContactsSchema, input);
  const db = getScopedDb(ctx);
  const where = await buildContactWhere(ctx, { search, contactType, companyId }, options);
  // By default the database orders and cuts the page (by the lowercase, accent-free name). A column sort needs the whole list in order, so
  // only the sort fields of every match are loaded, sorted in memory, and the page's rows are then loaded in full.
  let rows;
  if (!sort) {
    rows = await db.contact.findMany({ where, orderBy: [{ canonicalName: "asc" }, { id: "asc" }], skip: (page - 1) * limit, take: limit, select: CONTACT_LIST_SELECT });
  } else {
    const keys = await db.contact.findMany({ where, orderBy: [{ canonicalName: "asc" }, { id: "asc" }], select: { id: true, fullName: true, contactType: true, nationality: true } });
    const ids = paginateRows(sortRows(keys, sort, contactSortValue), page, limit).map((row) => row.id);
    const full = await db.contact.findMany({ where: { id: { in: ids } }, select: CONTACT_LIST_SELECT });
    rows = ids.flatMap((id) => full.filter((row) => row.id === id));
  }
  const withId = new Set((await db.contact.findMany({ where: { id: { in: rows.map((row) => row.id) }, idNumberEncrypted: { not: null } }, select: { id: true } })).map((row) => row.id));
  const links = await loadContactCompanyLinks(ctx, rows.map((row) => row.id));
  const details = await db.contactDetail.findMany({
    where: { deletedAt: null, contactId: { in: rows.map((row) => row.id) }, detailType: { in: ["EMAIL", "PHONE"] } },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { id: "asc" }],
    select: { contactId: true, detailType: true, value: true, companyId: true },
  });
  // General details first; one tied to a company is shown, with its company, only for a contact with no general one.
  const ordered = orderForCompany(details, null);
  const primary = pickPrimaryDetails(ordered);
  const labelOf = await loadCompanyLabel(ctx, ordered.map((detail) => detail.companyId));
  const tiedTo = (contactId: string, type: "EMAIL" | "PHONE") => ordered.find((detail) => detail.contactId === contactId && detail.detailType === type)?.companyId;
  return rows.map((row) => {
    const [emailOf, phoneOf] = [tiedTo(row.id, "EMAIL"), tiedTo(row.id, "PHONE")];
    return {
    id: row.id,
    contactType: row.contactType,
    fullName: row.fullName,
    corporateName: row.corporateName,
    identificationType: row.identificationType,
    idNumberMasked: maskIdNumber(row.idNumberPrefix, row.idNumberLast4, withId.has(row.id)),
    nationality: row.nationality,
    email: primary.get(row.id)?.email ?? null,
    phone: primary.get(row.id)?.phone ?? null,
    ...(emailOf ? { emailCompany: labelOf(emailOf) } : {}),
    ...(phoneOf ? { phoneCompany: labelOf(phoneOf) } : {}),
    companies: links.get(row.id) ?? [],
    isActive: row.isActive,
    updatedAt: row.updatedAt,
    };
  });
}
