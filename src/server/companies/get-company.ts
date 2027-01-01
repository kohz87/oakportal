import type { Ctx } from "@/lib/ctx/types";
import { isInOffice } from "@/lib/companies/is-in-office";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { withPersonKeys } from "@/server/contacts/with-person-keys";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadCompanyVerification } from "./load-company-verification";
import { getCompanySchema } from "./schemas";
import { toPlain } from "./to-plain";
import { pickPrimaryDetails } from "./pick-primary-details";
import { withoutIdSecrets } from "./without-id-secrets";
import { orderForCompany } from "@/lib/contacts/order-for-company";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

// Loads one live company with its related records. Each child list is a separate scoped query. Linked contacts are
// listed only for callers with contacts:read; others get contactCount and an empty contacts list.
export async function getCompany(ctx: Ctx, input: unknown) {
  const { companyId } = parseOrThrow(getCompanySchema, input);
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null } });
  if (!company) throw new NotFoundError("Company not found.");

  const [officers, shareholders, shareCapital, addresses, formerNames, charges, auditor, links, sharePointFolder, notes] =
    await Promise.all([
      db.companyOfficer.findMany({ where: { companyId }, orderBy: { name: "asc" } }),
      db.companyShareholder.findMany({ where: { companyId }, orderBy: [{ isCurrent: "desc" }, { name: "asc" }] }),
      db.shareCapital.findMany({ where: { companyId }, orderBy: { effectiveDate: "desc" } }),
      db.companyAddress.findMany({ where: { companyId }, orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }] }),
      db.companyFormerName.findMany({ where: { companyId }, orderBy: { effectiveFrom: "desc" } }),
      db.companyCharge.findMany({ where: { companyId }, orderBy: { registrationDate: "desc" } }),
      db.companyAuditor.findFirst({ where: { companyId } }),
      db.companyContact.findMany({ where: { companyId, deletedAt: null } }),
      db.companySharePointFolder.findFirst({ where: { companyId } }),
      db.noteTab.findMany({ where: { companyId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    ]);

  // Contact names, emails and phones are contacts data: without contacts:read the page gets a count only.
  const canReadContacts = await hasPermission(ctx, "contacts", "read");
  const contactIds = canReadContacts ? links.map((link) => link.contactId) : [];
  const peopleIds = canReadContacts ? [...new Set([...officers, ...shareholders].flatMap(({ contactId }) => (contactId ? [contactId] : [])))] : [];
  const [contacts, details, owners, verification, openContacts] = await Promise.all([
    contactIds.length === 0
      ? Promise.resolve([])
      : db.contact.findMany({
          where: { id: { in: contactIds } },
          select: { id: true, fullName: true, contactType: true },
        }),
    contactIds.length === 0
      ? Promise.resolve([])
      : db.contactDetail.findMany({
          where: { contactId: { in: contactIds }, detailType: { in: ["EMAIL", "PHONE"] }, deletedAt: null },
          orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
          select: { contactId: true, detailType: true, value: true, companyId: true },
        }),
    loadUserNames(ctx, company.ownerUserId ? [company.ownerUserId] : []),
    loadCompanyVerification(ctx, company),
    peopleIds.length === 0 ? Promise.resolve([]) : db.contact.findMany({ where: { id: { in: peopleIds }, deletedAt: null }, select: { id: true } }),
  ]);
  const contactById = new Map(contacts.map((contact) => [contact.id, contact]));
  // This company's own email and phone come first; one kept for another company is shown, with that company, only when there is nothing else.
  const ordered = orderForCompany(details, companyId);
  const detailsById = pickPrimaryDetails(ordered);
  const otherOf = (contactId: string, type: string) => {
    const tied = ordered.find((detail) => detail.contactId === contactId && detail.detailType === type)?.companyId;
    return tied && tied !== companyId ? tied : null;
  };
  const labelOf = await loadCompanyLabel(ctx, ordered.map((detail) => detail.companyId));

  // isCurrent as it is today, by the dates (isInOffice), for every page and tool that reads this.
  const today = sgToday();
  // Whose each post and holding is: the same key for one person only (groupPartyRows).
  const people = groupPartyRows(await withPersonKeys(db, [...officers.map(({ id, contactId, name, idNumberHash, idNumberPrefix, idNumberLast4 }) => ({ id, contactId, name, idNumberHash, idNumberPrefix, idNumberLast4, source: "officers" as const })), ...shareholders.map(({ id, contactId, name, idNumberHash, idNumberPrefix, idNumberLast4 }) => ({ id, contactId, name, idNumberHash, idNumberPrefix, idNumberLast4, source: "shareholders" as const }))]));
  const personKey = (id: string) => people.find(({ rows }) => rows.some((row) => row.id === id))!.key;
  const register = officers.map((officer) => ({ ...withoutIdSecrets(officer), isCurrent: isInOffice(officer, today), personKey: personKey(officer.id) })).sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

  return toPlain({
    company: { ...company, currentOfficerCount: register.filter((officer) => officer.isCurrent).length, ownerName: company.ownerUserId ? (owners.get(company.ownerUserId) ?? null) : null },
    officers: register,
    shareholders: shareholders.map((holder) => ({ ...withoutIdSecrets(holder), hasIdNumber: holder.idNumberHash !== null, personKey: personKey(holder.id) })),
    shareCapital,
    addresses,
    formerNames,
    charges,
    auditor,
    canReadContacts,
    // The contacts of officers and shareholders this person can open.
    openContactIds: openContacts.map((contact) => contact.id),
    contactCount: links.length,
    contacts: (canReadContacts ? links : []).map((link) => {
      const [emailOf, phoneOf] = [otherOf(link.contactId, "EMAIL"), otherOf(link.contactId, "PHONE")];
      return {
      id: link.id,
      relationship: link.relationship,
      isPrimary: link.isPrimary,
      isPoc: link.isPoc,
      contact: contactById.get(link.contactId) ?? null,
      email: detailsById.get(link.contactId)?.email ?? null,
      phone: detailsById.get(link.contactId)?.phone ?? null,
      ...(emailOf ? { emailCompany: labelOf(emailOf) } : {}),
      ...(phoneOf ? { phoneCompany: labelOf(phoneOf) } : {}),
      };
    }),
    sharePointFolder,
    notes,
    verification,
  });
}
