import { agreementPersonKey } from "@/lib/templates/agreement/agreement-person-key";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";

// An authorised representative as the agreement pinned it (name, role, and the e-mail and phone copied when it was drafted).
export function representativePerson(snapshot: Record<string, unknown>): OakDocPerson {
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  return {
    // The post they were chosen by, or their contact.
    ...(text(snapshot.id) ? { recordKey: agreementPersonKey(text(snapshot.id)) } : {}),
    ...(text(snapshot.id).startsWith("contact:") ? { fromContacts: true as const } : {}),
    name: text(snapshot.name),
    role: text(snapshot.role) ? formatOfficerRole(text(snapshot.role)) : "",
    rawRole: text(snapshot.role),
    email: text(snapshot.email),
    phone: text(snapshot.phone),
    address: "",
    identificationNumber: "",
    idLabel: "",
    isCorporate: false,
    nationality: "",
    appointmentDate: null,
  };
}
