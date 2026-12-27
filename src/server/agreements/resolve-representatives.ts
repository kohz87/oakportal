import type { AuthorizedRepresentativeSnapshot } from "./representative-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { contactDetailForCompany } from "@/lib/contacts/contact-detail-for-company";
import { agreementPersonKey } from "@/lib/templates/agreement/agreement-person-key";
import { inOfficeWhere } from "@/server/companies/in-office-where";

// id is how the agreement keeps them (agreement-person-key.ts); officerId is null for somebody from the contacts.
export type ResolvedSigner = { id: string; officerId: string | null; contactId: string | null; name: string; role: string; email: string | null };

export type ResolvedRepresentatives = {
  representatives: AuthorizedRepresentativeSnapshot[];
  signers: ResolvedSigner[];
};

// Authorised representatives and signers are current officers of the primary company, or people from the contacts ("contact:<id>"), who have the post their link to the company says, or none. Their contact email and
// phone are copied now so the agreement keeps them as they were when it was drafted. Who may choose from the contacts is asked where they are chosen (assert-may-pick-contacts.ts).
export async function resolveRepresentatives(
  ctx: Ctx,
  primaryCompanyId: string,
  representativeOfficerIds: readonly string[],
  signerOfficerIds: readonly string[],
): Promise<ResolvedRepresentatives> {
  await requirePermission(ctx, "companies", "read");
  const wanted = [...new Set([...representativeOfficerIds, ...signerOfficerIds])];
  const fromContacts = wanted.flatMap((id) => (id.startsWith("contact:") ? [id.slice("contact:".length)] : []));
  const scoped = getScopedDb(ctx);
  const officers = await scoped.companyOfficer.findMany({
    where: { id: { in: wanted }, companyId: primaryCompanyId, ...inOfficeWhere() },
    select: { id: true, name: true, role: true, contactId: true },
  });
  if (officers.length !== wanted.length - fromContacts.length) {
    throw new ValidationError("Choose current officers of the primary company.", {
      representativeOfficerIds: ["Only current officers of the primary company can be chosen."],
    });
  }
  const contacts = fromContacts.length ? await scoped.contact.findMany({ where: { id: { in: fromContacts }, deletedAt: null }, select: { id: true, fullName: true } }) : [];
  if (contacts.length !== fromContacts.length) {
    throw new ValidationError("Somebody chosen from the contacts is not there any more.", {
      representativeOfficerIds: ["Somebody chosen from the contacts is not there any more. Choose again."],
    });
  }
  const links = fromContacts.length ? await scoped.companyContact.findMany({ where: { companyId: primaryCompanyId, contactId: { in: fromContacts }, deletedAt: null }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { contactId: true, relationship: true } }) : [];
  const contactIds = [...officers.flatMap((officer) => (officer.contactId ? [officer.contactId] : [])), ...fromContacts];
  const details = contactIds.length
    ? await scoped.contactDetail.findMany({
        where: { contactId: { in: contactIds }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
        orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
        select: { contactId: true, detailType: true, value: true, companyId: true, isPrimary: true },
      })
    : [];
  const detailsOf = (contactId: string | null) => (contactId === null ? [] : details.filter((d) => d.contactId === contactId));
  // The primary company's email or phone when they have one, else their Main one (see contactDetailForCompany).
  const contactOf = (contactId: string | null, type: "EMAIL" | "PHONE") => contactDetailForCompany({ details: detailsOf(contactId) }, type, primaryCompanyId) || null;
  const byKey = new Map<string, Omit<ResolvedSigner, "id" | "email">>([
    ...officers.map((officer) => ["officer:" + officer.id, { name: officer.name, role: officer.role, officerId: officer.id, contactId: officer.contactId }] as const),
    ...contacts.map((contact) => ["contact:" + contact.id, { name: contact.fullName, role: links.find((link) => link.contactId === contact.id)?.relationship ?? "", officerId: null, contactId: contact.id }] as const),
  ]);
  return {
    representatives: representativeOfficerIds.map((id) => {
      const { name, role, contactId } = byKey.get(agreementPersonKey(id))!;
      return { id, name, role: role || null, email: contactOf(contactId, "EMAIL"), phone: contactOf(contactId, "PHONE") };
    }),
    signers: signerOfficerIds.map((id) => {
      const person = byKey.get(agreementPersonKey(id))!;
      return { id, ...person, email: contactOf(person.contactId, "EMAIL") };
    }),
  };
}
