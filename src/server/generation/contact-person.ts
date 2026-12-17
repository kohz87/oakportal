import { maskedId } from "@/lib/templates/masked-id";
import { idLabel } from "@/lib/templates/oak-doc/id-label";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";
import type { ContactDetails } from "./load-contact-details";

// A company contact as a person in a list; the role is how the contact relates to the company. A company contact shows its UEN.
export function contactPerson(
  link: {
    relationship: string;
    contact: { id: string; contactType: string; fullName: string; identificationType: string | null; idNumberPrefix: string | null; idNumberLast4: string | null; nationality: string | null; fullAddress: string | null; corporateUen: string | null };
  },
  details: ContactDetails,
): OakDocPerson {
  const { contact } = link;
  const corporate = contact.contactType === "CORPORATE";
  const uen = corporate && contact.corporateUen ? contact.corporateUen : null;
  return {
    name: contact.fullName,
    ...(uen ? {} : { idKey: "contact:" + contact.id }),
    role: link.relationship,
    rawRole: link.relationship,
    email: details.get(contact.id)?.email ?? "",
    phone: details.get(contact.id)?.phone ?? "",
    address: contact.fullAddress ?? "",
    identificationNumber: uen ?? maskedId(contact.idNumberPrefix, contact.idNumberLast4) ?? "",
    idLabel: idLabel(uen ? "UEN" : contact.identificationType, corporate),
    isCorporate: corporate,
    nationality: contact.nationality ?? "",
    appointmentDate: null,
  };
}
