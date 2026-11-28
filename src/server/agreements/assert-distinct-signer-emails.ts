import { ValidationError } from "@/lib/errors";

// Two signers cannot share one email address on an envelope. Checked before anything is created, so a refusal leaves no
// half-built envelope behind.
export function assertDistinctSignerEmails(signers: readonly { email: string | null }[]): void {
  const seen = new Set<string>();
  for (const signer of signers) {
    const email = signer.email?.trim().toLowerCase();
    if (!email) continue;
    if (seen.has(email)) {
      throw new ValidationError("Two signers cannot share the same email address. Give each signer their own email before sending.", {
        agreement: ["Two signers cannot share the same email address."],
      });
    }
    seen.add(email);
  }
}
