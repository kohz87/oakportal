import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { maskedId } from "@/lib/templates/masked-id";
import { idLabel } from "@/lib/templates/oak-doc/id-label";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";
import type { ContactDetails } from "./load-contact-details";

// An officer as a person in a list: role in words, masked ID number, the linked contact's primary e-mail and phone.
export function officerPerson(
  officer: { id?: string; contactId: string | null; role: string; name: string; identificationType: string | null; idNumberPrefix: string | null; idNumberLast4: string | null; nationality: string | null; address: string | null; appointmentDate: Date | null },
  details: ContactDetails,
): OakDocPerson {
  const contact = details.get(officer.contactId ?? "");
  return {
    name: officer.name,
    ...(officer.id ? { idKey: "officer:" + officer.id } : {}),
    role: formatOfficerRole(officer.role),
    rawRole: officer.role,
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    address: officer.address ?? "",
    identificationNumber: maskedId(officer.idNumberPrefix, officer.idNumberLast4) ?? "",
    idLabel: idLabel(officer.identificationType, false),
    isCorporate: false,
    nationality: officer.nationality ?? "",
    appointmentDate: officer.appointmentDate,
  };
}
