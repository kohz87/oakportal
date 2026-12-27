import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanyPerson, PersonHeading } from "@/lib/templates/company-answers/company-answer-types";
import { maskedId } from "@/lib/templates/masked-id";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { idNumberKey } from "@/server/contacts/id-number-key";
import { contactPerson } from "../contact-person";
import { loadContactDetails } from "../load-contact-details";
import { officerPerson } from "../officer-person";
import { OFFICER_SELECT } from "../officer-select";
import { shareholderPerson } from "../people/shareholder-person";
import { PERSON_CONTACT_SELECT } from "./person-contact-select";

const DIRECTOR_ROLES: readonly string[] = ["DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR"];

// A person with the record each heading they fit reads from, so "director" prints the director's post and not another one. Server only.
// recordKeys: the keys of their own posts and holdings, by which an answer from before their ID number was known to be a contact's names them.
export type CompanyPersonRecord = CompanyPerson & { records: Partial<Record<PersonHeading, OakDocPerson>>; recordKeys: string[] };

// contactsHidden: the person asking may not read contacts, so what comes from there must not be shown to them (listCompanyPeople).
export type CompanyPeople = { companyId: string; companyName: string; people: CompanyPersonRecord[]; contactsHidden: boolean };

// The current people of one company: officers in office today, shareholders and its contacts. One person has one key across the lists
// (groupPartyRows); two who share a name stay two. Nobody who has left office is in it. For the server's own use: the browser gets listCompanyPeople.
export async function loadCompanyPeople(ctx: Ctx, companyId: string): Promise<CompanyPeople> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const contactsHidden = !(await hasPermission(ctx, "contacts", "read"));
  const [officers, holders, links] = await Promise.all([
    db.companyOfficer.findMany({
      where: { companyId, ...inOfficeWhere() },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { ...OFFICER_SELECT, idNumberHash: true },
    }),
    db.companyShareholder.findMany({
      where: { companyId, isCurrent: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, contactId: true, name: true, shareholderType: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, idNumberHash: true, nationality: true, address: true, allotmentDate: true, shareClass: true },
    }),
    db.companyContact.findMany({ where: { companyId, deletedAt: null }, orderBy: [{ isPrimary: "desc" }, { id: "asc" }], select: { contactId: true, relationship: true } }),
  ]);
  const contactIds = [...officers, ...holders, ...links].flatMap((row) => (row.contactId ? [row.contactId] : []));
  const [contacts, details] = await Promise.all([
    db.contact.findMany({ where: { id: { in: contactIds }, deletedAt: null }, select: { ...PERSON_CONTACT_SELECT, idNumberHash: true } }),
    loadContactDetails(ctx, contactIds),
  ]);
  const contactOf = new Map(contacts.map((contact) => [contact.id, contact]));
  const linked = links.filter((link, index) => contactOf.has(link.contactId) && links.findIndex((other) => other.contactId === link.contactId) === index);
  const rows = [
    ...officers.map((row) => ({ id: row.id, source: "officers" as const, contactId: row.contactId, numberKey: idNumberKey(row), hasNumber: row.idNumberHash !== null, name: row.name, role: row.role as string, address: row.address })),
    ...holders.map((row) => ({ id: row.id, source: "shareholders" as const, contactId: row.contactId, numberKey: idNumberKey(row), hasNumber: row.idNumberHash !== null, name: row.name, role: row.shareClass, address: row.address })),
    ...linked.map((link) => ({ id: link.contactId, source: "contacts" as const, contactId: link.contactId, numberKey: null, hasNumber: false, name: contactOf.get(link.contactId)!.fullName, role: "", address: null })),
  ].map((row) => ({ ...row, contactName: contactOf.get(row.contactId ?? "")?.fullName ?? null, contactNumberKey: idNumberKey(contactOf.get(row.contactId ?? "")) }));
  const people = groupPartyRows(rows)
    .map(({ key, rows: group }): CompanyPersonRecord => {
      const first = group[0]!;
      const contact = key.startsWith("contact:") ? contactOf.get(key.slice("contact:".length)) : undefined;
      const corporateContact = contact?.contactType === "CORPORATE" ? contact : undefined;
      const records: Partial<Record<PersonHeading, OakDocPerson>> = {};
      for (const row of group) {
        const officer = row.source === "officers" ? officers.find((item) => item.id === row.id) : undefined;
        const holder = row.source === "shareholders" ? holders.find((item) => item.id === row.id) : undefined;
        const link = row.source === "contacts" ? linked.find((item) => item.contactId === row.id) : undefined;
        if (officer) records[DIRECTOR_ROLES.includes(officer.role) ? "directors" : officer.role === "SECRETARY" ? "secretaries" : "officers"] ??= officerPerson(officer, details);
        if (holder) records.shareholders ??= shareholderPerson(holder, details, corporateContact);
        if (link && contact) records.contacts ??= contactPerson({ relationship: link.relationship, contact }, details);
      }
      const known = Object.values(records);
      const shown = contactsHidden ? known.filter((person) => person !== records.contacts) : known;
      const own = [...officers, ...holders].find((row) => group.some((item) => item.id === row.id) && row.idNumberLast4) ?? (contactsHidden ? undefined : contact);
      const numbered = own ? maskedId(own.idNumberPrefix, own.idNumberLast4) : null;
      const address = shown.find((person) => person.address)?.address ?? "";
      const isNameOnly = group.every((row) => !row.contactId && !row.hasNumber);
      return {
        key,
        recordKeys: group.flatMap(({ source, id }) => (source === "contacts" ? [] : [(source === "officers" ? "officer:" : "shareholder:") + id])),
        name: first.name,
        headings: Object.keys(records) as PersonHeading[],
        corporate: corporateContact !== undefined || known.some((person) => person.isCorporate),
        // An ID number, e-mail or address that only the contact holds is contacts data.
        detail: numbered ?? (isNameOnly ? "recorded by name only" + (address ? ", " + address : "") : (!contactsHidden && known.find((person) => person.email)?.email) || address || (group.some((row) => row.contactId) ? "" : "recorded with an ID number")),
        records,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || (a.key < b.key ? -1 : 1));
  return { companyId, companyName: company.name, people, contactsHidden };
}
