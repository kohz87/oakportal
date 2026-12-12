import type { WizardSigner } from "./wizard-types";

// Moves the signer at index one place earlier (by -1) or later (by 1) in the order. An edge that cannot move stays as it is.
export function moveSigner(signers: readonly WizardSigner[], index: number, by: -1 | 1): WizardSigner[] {
  const target = index + by;
  if (index < 0 || index >= signers.length || target < 0 || target >= signers.length) return [...signers];
  const copy = [...signers];
  [copy[index], copy[target]] = [copy[target]!, copy[index]!];
  return copy;
}
