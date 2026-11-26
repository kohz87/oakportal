
import type { EnvelopeViewRecipient } from "./envelope-view-data";
import type { WizardSigner } from "./wizard-types";

// A saved signer as the wizard keeps it.
export function signerFromRecipient(recipient: EnvelopeViewRecipient): WizardSigner {
  return {
    id: recipient.id,
    name: recipient.name,
    role: recipient.role,
    email: recipient.email,
    address: recipient.address,
    contactId: recipient.contactId,
    officerId: recipient.officerId,
    group: recipient.signingGroup ?? "A",
    documentIds: recipient.documentIds,
  };
}
