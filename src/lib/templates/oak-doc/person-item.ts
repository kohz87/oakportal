import { dateText } from "@/lib/templates/date-text";
import type { OakDocItem, OakDocPerson } from "./oak-doc-types";
import { phoneAfterEmail } from "./phone-after-email";
import { singaporeIsoDate } from "./singapore-iso-date";

// One person of a contact, officer, signer or authorised representative list, as the item values under the list's name
// ("contact", "officer", "signer", "authorisedRepresentative"). Details Oakportal does not hold are blank.
export function personItem(namespace: string, person: OakDocPerson): OakDocItem {
  const email = person.email.trim();
  const phone = person.phone.trim();
  const values: Record<string, string> = {
    name: person.name,
    role: person.role,
    email,
    phone,
    phoneAfterEmail: phoneAfterEmail(email, phone),
    address: person.address,
    identificationNumber: person.identificationNumber,
    idLabel: person.idLabel,
    isCorporate: person.isCorporate ? "Yes" : "",
    nationality: person.nationality,
    appointmentDate: dateText(person.appointmentDate) ?? "",
  };
  const iso = singaporeIsoDate(person.appointmentDate);
  return {
    person: person.name,
    ...(person.idKey ? { idKey: person.idKey } : {}),
    ...(person.recordKey ? { recordKey: person.recordKey } : {}),
    ...(person.fromContacts ? { fromContacts: true as const } : {}),
    values: Object.fromEntries(Object.entries(values).map(([key, value]) => [namespace + "." + key, value])),
    dates: iso ? { [namespace + ".appointmentDate"]: iso } : {},
  };
}
