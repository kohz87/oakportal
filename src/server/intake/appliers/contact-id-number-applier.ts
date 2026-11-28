import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { AppError } from "@/lib/errors";
import { idNumberProblem } from "@/server/contacts/id-number-problem";
import { updateContact } from "@/server/contacts/update-contact";
import { readIdNumberValue } from "../read-id-number-value";
import type { FieldForApply, IntakeApplier, ProposalForApply } from "./intake-applier";

const CONTACT_ID_NUMBER_KEY = "contact.idNumber";

// Writes an accepted contact ID number. The clear number is decrypted here only, after a person accepted it.
// A contact without an ID type gets one inferred only when the number passes the NRIC / FIN check letter; if that is not
// possible the item fails alone. A contact typed NRIC or FIN must hold a number that passes the check.
export const contactIdNumberApplier: IntakeApplier = {
  id: "contact-id-number",
  claimsField: (fieldKey) => fieldKey === CONTACT_ID_NUMBER_KEY,
  async apply(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
    if (!proposal.contactId) throw new AppError("This item is not linked to a contact.", "NO_CONTACT", 422);
    const field = fields.find((item) => item.fieldKey === CONTACT_ID_NUMBER_KEY);
    if (!field) return;
    const idNumber = normalizeIdNumber(readIdNumberValue(field.incomingValue));
    const contact = await getScopedDb(ctx).contact.findFirst({
      where: { id: proposal.contactId },
      select: { identificationType: true },
    });
    if (!contact) throw new AppError("This contact was not found.", "NO_CONTACT", 422);
    const checked = checkNricFin(idNumber);
    const type = contact.identificationType;
    if (idNumberProblem(type, idNumber)) {
      throw new AppError("This is not a valid NRIC or FIN number. Check it for typing mistakes.", "ID_NUMBER_INVALID", 422);
    }
    const identificationType = type ?? checked;
    if (!identificationType) throw new AppError("Set the contact's ID type first", "ID_TYPE_REQUIRED", 422);
    await updateContact(ctx, { contactId: proposal.contactId, idNumber, identificationType });
  },
};
