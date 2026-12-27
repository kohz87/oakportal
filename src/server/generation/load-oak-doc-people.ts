import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { OakDocPeople } from "@/lib/templates/oak-doc/oak-doc-types";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { withContactNumbers } from "@/server/contacts/with-contact-numbers";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { storedAgreementPeople } from "@/server/agreements/stored-agreement-people";
import { findAgreementId, type AgreementOf } from "./agreement/find-agreement-id";
import { contactPerson } from "./contact-person";
import { loadContactDetails } from "./load-contact-details";
import { OFFICER_SELECT } from "./officer-select";
import { officerPerson } from "./officer-person";
import { representativePerson } from "./representative-person";

const CONTACT_SELECT = { id: true, contactType: true, fullName: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, fullAddress: true, corporateUen: true } as const;

// The people a Word template's lists print, from the company record: its contacts, its current officers, and (for an engagement
// letter) the signers and authorised representatives chosen on the agreement. E-mail and phone are each person's primary ones; ID
// numbers are masked, the full number is never read.
export async function loadOakDocPeople(ctx: Ctx, input: { companyId: string } & AgreementOf): Promise<OakDocPeople> {
  const db = getScopedDb(ctx);
  const agreementId = await findAgreementId(ctx, input);
  const [linkRows, officers, agreement] = await Promise.all([
    db.companyContact.findMany({
      where: { companyId: input.companyId, deletedAt: null },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      select: { contactId: true, relationship: true },
    }),
    db.companyOfficer.findMany({ where: { companyId: input.companyId, ...inOfficeWhere() }, orderBy: { name: "asc" }, select: { ...OFFICER_SELECT, idNumberHash: true } }),
    agreementId ? db.serviceAgreement.findFirst({ where: { id: agreementId }, select: { authorizedRepresentativeSnapshots: true, signerContactIds: true } }) : null,
  ]);
  const contacts = linkRows.length ? await db.contact.findMany({ where: { id: { in: linkRows.map((link) => link.contactId) }, deletedAt: null }, select: CONTACT_SELECT }) : [];
  const links = linkRows.flatMap((link) => {
    const contact = contacts.find((row) => row.id === link.contactId);
    return contact ? [{ relationship: link.relationship, contact }] : [];
  });
  const { signerIds, representatives } = storedAgreementPeople(agreement);
  const signerContactIds = signerIds.flatMap((id) => (id.startsWith("contact:") ? [id.slice("contact:".length)] : []));
  // Also one who is not in the contacts any more, as an officer who left: the agreement still names them, and says so (list-gone-people.ts).
  const signerContacts = signerContactIds.length ? await db.contact.findMany({ where: { id: { in: signerContactIds } }, select: CONTACT_SELECT }) : [];
  const signerOfficers = signerIds.length ? await db.companyOfficer.findMany({ where: { id: { in: signerIds } }, select: OFFICER_SELECT }) : [];
  const details = await loadContactDetails(ctx, [
    ...links.map((link) => link.contact.id),
    ...signerContacts.map((contact) => contact.id),
    ...[...officers, ...signerOfficers].flatMap((officer) => (officer.contactId ? [officer.contactId] : [])),
  ]);
  const people = groupPartyRows((await withContactNumbers(db, officers)).map((officer) => ({ ...officer, source: "officers" as const })));
  const personKeyOf = (id: string) => people.find(({ rows }) => rows.some((row) => row.id === id))!.key;
  return {
    contacts: links.map((link) => contactPerson(link, details)),
    officers: officers.map((officer) => ({ ...officerPerson(officer, details), personKey: personKeyOf(officer.id) })),
    signers: signerIds.flatMap((id) => [
      ...signerOfficers.filter((officer) => officer.id === id).map((officer) => officerPerson(officer, details)),
      // From the contacts: the post their link to the company says, or none.
      ...signerContacts.filter((contact) => "contact:" + contact.id === id).map((contact) => ({ ...contactPerson({ relationship: linkRows.find((link) => link.contactId === contact.id)?.relationship ?? "", contact }, details), recordKey: id, fromContacts: true as const })),
    ]),
    representatives: representatives.map(representativePerson),
  };
}
