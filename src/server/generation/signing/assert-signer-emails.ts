import { signerEmailProblem } from "@/app/(staff)/documents/esigning/new/_lib/signer-email-problem";
import { assertDistinctSignerEmails } from "@/server/agreements/assert-distinct-signer-emails";
import { ValidationError } from "@/lib/errors";

// Every signer needs an email of their own before anything is finalised or made for them.
export function assertSignerEmails(signers: readonly { name: string; email: string }[]): void {
  for (const { name, email } of signers) {
    const problem = signerEmailProblem(email, "Enter a valid email address.");
    if (problem) throw new ValidationError(name + ": " + problem);
  }
  assertDistinctSignerEmails(signers);
}
