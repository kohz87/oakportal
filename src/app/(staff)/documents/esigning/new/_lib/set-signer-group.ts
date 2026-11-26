
import type { GroupLetter, WizardSigner } from "./wizard-types";

// Puts a signer into a group for the groups order.
export function setSignerGroup(signers: readonly WizardSigner[], signerId: string, group: GroupLetter): WizardSigner[] {
  return signers.map((signer) => (signer.id === signerId ? { ...signer, group } : signer));
}
