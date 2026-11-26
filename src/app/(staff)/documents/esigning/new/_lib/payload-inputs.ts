
import type { WizardCopyRecipient, WizardSigner } from "./wizard-types";
import { requiresAccessCode } from "./access-code";
import type { AccessChoice } from "./wizard-types";

// The recipients the service takes: signers first (with their order and group), then CC copies.
export function recipientInputs(
  signers: readonly WizardSigner[],
  copyTo: readonly WizardCopyRecipient[],
  access: AccessChoice,
) {
  const withCode = requiresAccessCode(access);
  const signerInputs = signers.map((signer, index) => ({
    id: signer.id,
    type: "SIGNER" as const,
    name: signer.name,
    email: signer.email,
    role: signer.role,
    address: signer.address,
    contactId: signer.contactId,
    officerId: signer.officerId,
    group: signer.group,
    documentIds: signer.documentIds,
    order: index + 1,
    requiresAccessCode: withCode,
  }));
  const copyInputs = copyTo.map((copy, index) => ({
    id: copy.id,
    type: "CC" as const,
    name: copy.name,
    email: copy.email,
    role: "CC",
    address: "",
    contactId: null,
    officerId: null,
    group: "A" as const,
    documentIds: [] as string[],
    order: signerInputs.length + index + 1,
    requiresAccessCode: false,
  }));
  return [...signerInputs, ...copyInputs];
}
