import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";

// What one picked person is asked. A question for companies only (the authorised signatory) is asked only of a company.
export function personFieldsAsked(fields: readonly OakDocPersonField[], party: Pick<Party, "corporate">): OakDocPersonField[] {
  return fields.filter((field) => !(field.corporateOnly || field.key === "authorised_signatory") || party.corporate);
}
