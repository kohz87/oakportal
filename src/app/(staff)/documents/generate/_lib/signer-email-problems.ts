import { signerEmailProblem } from "../../esigning/new/_lib/signer-email-problem";

// What is wrong with the email of each signer of one company, by signer; nothing for those that are right. Two signers of one envelope cannot share an address.
export function signerEmailProblems(signers: readonly { key: string; name: string; email: string }[]): Record<string, string> {
  const norm = (email: string) => email.trim().toLowerCase();
  return Object.fromEntries(
    signers.flatMap(({ key, email }, index) => {
      if (norm(email) === "") return [[key, "Enter an email address."]];
      const invalid = signerEmailProblem(email, "Enter a valid email address.");
      if (invalid) return [[key, invalid]];
      const other = signers.slice(0, index).find((one) => norm(one.email) === norm(email));
      return other ? [[key, other.name + " already uses this email. Each signer needs their own."]] : [];
    }),
  );
}
