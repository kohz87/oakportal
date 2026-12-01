import { fieldPresetFor } from "./field-preset-for";
import type { FieldKind, WizardSigner } from "./wizard-types";

// "Signature for Ana Lim": what the selected field is and whose it is.
export function fieldSummary(kind: FieldKind, signers: readonly WizardSigner[], signerId: string): string {
  const name = signers.find((signer) => signer.id === signerId)?.name || "signer";
  return fieldPresetFor(kind).label + " for " + name;
}
