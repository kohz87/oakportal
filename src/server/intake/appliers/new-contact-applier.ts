import { applyNewContact } from "./apply-new-contact";
import type { IntakeApplier } from "./intake-applier";
import { NEW_CONTACT_FIELDS, NEW_CONTACT_PREFIX } from "./new-contact-field-keys";

// New contact proposals: the newContact. fields of one proposal are written by one createContact call, when a person accepts them. A new
// contact is never written automatically (DECISIONS 5).
export const newContactApplier: IntakeApplier = {
  id: "new-contact",
  claimsField: (fieldKey) =>
    fieldKey.startsWith(NEW_CONTACT_PREFIX) && (NEW_CONTACT_FIELDS as readonly string[]).includes(fieldKey.slice(NEW_CONTACT_PREFIX.length)),
  apply: applyNewContact,
};
