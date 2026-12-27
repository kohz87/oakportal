import { isCompanyOfficer } from "@/lib/contacts/is-company-officer";
import type { PersonEntry } from "@/lib/contacts/same-person/person-entry";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { idNumberKey, type StoredNumber } from "@/server/contacts/id-number-key";
import { withPersonKeys } from "@/server/contacts/with-person-keys";
import { inOfficeWhere } from "../in-office-where";

const SELECT = { id: true, name: true, contactId: true, identificationType: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true, nationality: true } as const;
const OF_PEOPLE = ["NRIC", "FIN", "PASSPORT"];

// The people in office and the current shareholders of a company, one entry for each post and holding, as the question "Same person?" reads them. Officers come first. showsContacts: whoever reads it may see the ID number of a contact. Server only.
export async function loadPersonEntries(db: Pick<ScopedTx, "companyOfficer" | "companyShareholder" | "contact">, companyId: string, showsContacts = false): Promise<PersonEntry[]> {
  const orderBy = [{ name: "asc" as const }, { id: "asc" as const }];
  const officers = await db.companyOfficer.findMany({ where: { companyId, ...inOfficeWhere() }, orderBy, select: { ...SELECT, role: true } });
  const holders = await db.companyShareholder.findMany({ where: { companyId, isCurrent: true }, orderBy, select: { ...SELECT, shareholderType: true } });
  const ids = [...officers, ...holders].flatMap(({ contactId }) => contactId ?? []);
  const contacts = ids.length === 0 ? [] : await db.contact.findMany({ where: { id: { in: ids } }, select: { id: true, contactType: true, nationality: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true } });
  const isPerson = (type: string | null) => type !== null && OF_PEOPLE.includes(type);
  const rows = [
    ...officers.map(({ id, role, ...row }) => ({ ...row, key: "officer:" + id, what: formatOfficerRole(role), kind: isCompanyOfficer(row) ? ("company" as const) : isPerson(row.identificationType) ? ("person" as const) : null })),
    ...holders.map(({ id, shareholderType, ...row }) => ({ ...row, key: "shareholder:" + id, what: "Shareholder", kind: shareholderType === "CORPORATE" || isCompanyOfficer(row) ? ("company" as const) : ("person" as const) })),
  ];
  const numbersOf = (stored: StoredNumber | undefined, isShown = true) => (stored?.idNumberHash ? [{ hash: stored.idNumberHash, said: !isShown ? "an ID number in the contacts" : idNumberKey(stored) ? "ID ending " + stored.idNumberLast4 : "an ID number that can't be compared" }] : []);
  return (await withPersonKeys(db, rows)).map(({ key, what, name, contactId, numberKey, contactName, contactNumberKey, nationality, kind }, at) => {
    const contact = contacts.find(({ id }) => id === contactId);
    return { key, what, name, contactId, numberKey, contactName, contactNumberKey, numbers: [...numbersOf(rows[at]), ...numbersOf(contact, showsContacts)], nationalities: [nationality, contact?.nationality].flatMap((one) => one ?? []), kind: contact ? (contact.contactType === "CORPORATE" ? "company" : "person") : kind };
  });
}
