import type { WizardField, WizardSigner } from "./wizard-types";

// Removes a signer and the fields placed for them.
export function removeSigner(
  signers: readonly WizardSigner[],
  fields: readonly WizardField[],
  signerId: string,
): { signers: WizardSigner[]; fields: WizardField[] } {
  return {
    signers: signers.filter((signer) => signer.id !== signerId),
    fields: fields.filter((field) => field.signerId !== signerId),
  };
}
