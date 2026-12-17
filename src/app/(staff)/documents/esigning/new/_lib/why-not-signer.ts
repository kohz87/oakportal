import { findSameSigner } from "./find-same-signer";
import type { WizardSigner } from "./wizard-types";

// Why this person cannot be added as a signer, in words for the screen; null when they can.
export function whyNotSigner(signers: readonly WizardSigner[], input: { contactId: string | null; name: string; email: string; officerIds?: readonly string[] }): string | null {
  const same = findSameSigner(signers, input);
  if (!same) return null;
  return same.name.toLowerCase() === input.name.trim().toLowerCase()
    ? same.name + " is already a signer."
    : same.name + " is already a signer with this email.";
}
