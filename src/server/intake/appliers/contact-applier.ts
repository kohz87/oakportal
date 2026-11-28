import { AppError } from "@/lib/errors";
import { updateContact } from "@/server/contacts/update-contact";
import { assertLiveValuesUnchanged } from "./assert-live-values-unchanged";
import { buildContactPatch } from "./build-contact-patch";
import { CONTACT_FIELD_KEYS, CONTACT_KEY_PREFIX, keyWithin } from "./field-keys";
import type { IntakeApplier } from "./intake-applier";

// Contact fields except the ID number, which contact-id-number-applier writes.
export const contactApplier: IntakeApplier = {
  id: "contact-fields",
  claimsField: (fieldKey) =>
    fieldKey.startsWith(CONTACT_KEY_PREFIX) && CONTACT_FIELD_KEYS.includes(keyWithin(fieldKey, CONTACT_KEY_PREFIX)),
  async apply(ctx, proposal, fields) {
    if (!proposal.contactId) throw new AppError("This item is not linked to a contact.", "NO_CONTACT", 422);
    const patch = buildContactPatch(fields);
    if (Object.keys(patch).length === 0) return;
    await assertLiveValuesUnchanged(ctx, proposal, fields);
    await updateContact(ctx, { contactId: proposal.contactId, ...patch });
  },
};
