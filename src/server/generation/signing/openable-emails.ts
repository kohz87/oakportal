import { signerEmailProblem } from "@/app/(staff)/documents/esigning/new/_lib/signer-email-problem";

// The signers as a draft envelope takes them: an email that is not valid yet, or that an earlier signer already has, is left for e-signing to ask for.
export function openableEmails<T extends { email: string }>(signers: readonly T[]): T[] {
  const taken = new Set<string>();
  return signers.map((signer) => {
    const email = signer.email.trim();
    const free = signerEmailProblem(email, "no") === null && !taken.has(email.toLowerCase());
    if (free) taken.add(email.toLowerCase());
    return { ...signer, email: free ? email : "" };
  });
}
