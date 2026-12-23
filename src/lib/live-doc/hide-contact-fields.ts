import { HIDDEN_CONTACT_VALUE } from "./hidden-contact-value";
import type { LivePerson } from "./live-state-schema";

const CONTACT_FIELDS = ["email", "phone", "phoneAfterEmail"];

// A listed person as somebody who may not read contacts gets them: what is read from the contacts reads the same for everyone, blank or not.
export function hideContactFields(person: LivePerson): LivePerson {
  return {
    ...person,
    fields: Object.fromEntries(Object.entries(person.fields).map(([key, field]) => [key, field.source !== "person" && (field.source === "contact" || CONTACT_FIELDS.includes(key)) ? { value: HIDDEN_CONTACT_VALUE, source: field.source } : field])),
  };
}
