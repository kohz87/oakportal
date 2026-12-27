import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { PartyRow } from "@/lib/templates/party/party-types";
import { tellApart } from "@/lib/templates/party/tell-apart";
import { whoseRows } from "@/lib/templates/party/whose-rows";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadContactDetails } from "../load-contact-details";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { idNumberKey } from "@/server/contacts/id-number-key";

const IDENTITY = { idNumberHash: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true } as const;

// The current officers and shareholders of a company, one row each, with whose it is (whoseRows) and, where two people have one name, what tells them apart. Server only: rows
// are never returned by an action (use loadCompanyParties for the browser).
export async function loadPartyRows(ctx: Ctx, companyId: string): Promise<{ companyName: string; rows: PartyRow[] }> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { companyId, ...inOfficeWhere() }, orderBy: { name: "asc" }, select: { id: true, contactId: true, name: true, role: true, ...IDENTITY, address: true } }),
    db.companyShareholder.findMany({ where: { companyId, isCurrent: true }, orderBy: { name: "asc" }, select: { id: true, contactId: true, name: true, shareholderType: true, ...IDENTITY, address: true } }),
  ]);
  const contactIds = [...officers, ...holders].flatMap((row) => (row.contactId ? [row.contactId] : []));
  const linked = contactIds.length ? await db.contact.findMany({ where: { id: { in: contactIds } }, select: { id: true, fullName: true, contactType: true, ...IDENTITY, fullAddress: true } }) : [];
  const identity = (row: (typeof officers)[number] | (typeof holders)[number]) => {
    const contact = linked.find((one) => one.id === row.contactId);
    const { identificationType, idNumberPrefix, idNumberLast4, nationality, address, id, contactId, name } = row;
    return { id, contactId, name, numberKey: idNumberKey(row), hasNumber: row.idNumberHash !== null, identificationType, idNumberPrefix, idNumberLast4, nationality, address, contactName: contact?.fullName ?? null, contactNumberKey: idNumberKey(contact), corporate: contact?.contactType === "CORPORATE", contact: contact ? { identificationType: contact.identificationType, nationality: contact.nationality, address: contact.fullAddress } : null };
  };
  const rows = whoseRows([
    ...officers.map((officer) => ({ ...identity(officer), source: "officers" as const, role: officer.role as string })),
    ...holders.map((holder) => {
      const own = identity(holder);
      return { ...own, source: "shareholders" as const, role: "", corporate: own.corporate || holder.shareholderType === "CORPORATE" };
    }),
  ]);
  // Read only when somebody shares a name; a contact's own email and number only for who may read contacts.
  const hasNamesakes = tellApart(rows.map((row) => ({ ...row, email: "", contactIdNumber: null }))).size > 0;
  const mayRead = hasNamesakes && (await hasPermission(ctx, "contacts", "read"));
  const details = mayRead ? await loadContactDetails(ctx, contactIds) : new Map<string, { email: string }>();
  const apart = tellApart(
    rows.map((row) => {
      const contact = mayRead ? linked.find((one) => one.id === row.contactId) : undefined;
      return { ...row, contact: mayRead ? row.contact : null, email: details.get(row.contactId ?? "")?.email ?? "", contactIdNumber: contact ? { prefix: contact.idNumberPrefix, last4: contact.idNumberLast4 } : null };
    }),
  );
  return {
    companyName: company.name,
    rows: rows.map(({ id, source, contactId, numberKey, contactName, contactNumberKey, name, role, corporate, self, person }): PartyRow => ({ id, source, contactId, numberKey, contactName, contactNumberKey, name, role, corporate, self, person, ...(apart.has(person) ? { detail: apart.get(person)! } : {}) })),
  };
}
