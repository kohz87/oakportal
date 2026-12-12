// How many fields one signer has across the envelope, and whether one of them is a signature.
import type { WizardField } from "./wizard-types";

export function signerFieldSummary(fields: readonly WizardField[], signerId: string): { count: number; hasSignature: boolean } {
  const mine = fields.filter((field) => field.signerId === signerId);
  return { count: mine.length, hasSignature: mine.some((field) => field.kind === "SIGNATURE") };
}
