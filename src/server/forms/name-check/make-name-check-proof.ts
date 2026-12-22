import { nameCheckProofMac } from "./name-check-proof-mac";

// How long a proof of a company name check stays good: one day.
export const NAME_CHECK_PROOF_TTL_MS = 24 * 60 * 60 * 1000;

// A signed proof that the check route checked this name for this question of this form: <expiresAtSec>.<mac>. It passes that
// name only, so a proof cannot be used for another name, question or form.
export function makeNameCheckProof(input: { formId: string; fieldKey: string; name: string; nowMs: number }): string {
  const expiresAtSec = Math.floor((input.nowMs + NAME_CHECK_PROOF_TTL_MS) / 1000);
  return expiresAtSec + "." + nameCheckProofMac(input.formId, input.fieldKey, input.name, expiresAtSec);
}
