
import type { WizardSigner } from "./wizard-types";

// Moves a signer one place up the order. The first signer cannot move up.
export function moveSignerUp(signers: readonly WizardSigner[], index: number): WizardSigner[] {
  if (index <= 0 || index >= signers.length) return [...signers];
  const copy = [...signers];
  [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
  return copy;
}
