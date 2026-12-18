import { contactDetailForCompany } from "@/lib/contacts/contact-detail-for-company";
import { isCompanyOfficer } from "@/lib/contacts/is-company-officer";
import { isOftenFirmRole } from "@/lib/contacts/is-often-firm-role";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { getContact } from "@/server/contacts/get-contact";
import type { SignerSource } from "../_lib/signer-source-types";

// An officer on record. Email comes from the linked contact when there is one and it can be read: without contacts read,
// or with an archived contact, the officer is still listed, with no email.
export async function officerSignerSource(
  ctx: Ctx,
  officer: { id: string; name: string; role: string; address: string | null; contactId: string | null; identificationType?: string | null },
  canReadContacts: boolean,
  /** The envelope's company, whose email for the contact comes first. */
  companyId: string | null = null,
): Promise<SignerSource> {
  const contact =
    officer.contactId && canReadContacts
      ? await getContact(ctx, { contactId: officer.contactId }).catch((err: unknown) => {
          if (err instanceof NotFoundError) return null;
          throw err;
        })
      : null;
  const archived = officer.contactId !== null && canReadContacts && contact === null;
  return {
    key: "officer-" + officer.id,
    name: officer.name,
    role: humanizeEnum(officer.role),
    email: contact ? contactDetailForCompany(contact, "EMAIL", companyId) : "",
    address: officer.address ?? contact?.contact.fullAddress ?? "",
    // An archived contact is not carried onto the signer.
    contactId: archived ? null : officer.contactId,
    officerId: officer.id,
    isCompany: isCompanyOfficer(officer),
    contactUnavailable: officer.contactId !== null && contact === null,
    // Only a new contact can be a firm taken for a person; an officer with a contact already keeps the ticked box.
    saveByDefault: officer.contactId !== null || !!officer.identificationType || !isOftenFirmRole(officer.role),
  };
}
