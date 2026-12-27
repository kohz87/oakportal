import type { SendProblem } from "./find-send-problems";

// A signer who must enter a one-time code, where email is not set up: no code can reach them.
export const CODE_WITHOUT_EMAIL = "CODE_WITHOUT_EMAIL";

// The "needs an email address" rules, worded as the send check words them. Pure and client safe, so the wizard can run it too.
// Email delivery needs an address for every signer. Otherwise a signer who must enter a one-time code needs one to receive it.
// Where email is not set up nothing is emailed, so no address is missing; but nobody can get a code either.
export function findEmailProblems(input: {
  deliveryMethod: "EMAIL" | "SHARE_LINK";
  /** Email is not set up here. */
  mailOff?: boolean;
  signers: { id: string; name: string; email: string | null; requiresAccessCode?: boolean }[];
}): SendProblem[] {
  const problems: SendProblem[] = [];
  if (input.mailOff) {
    if (input.signers.some((signer) => signer.requiresAccessCode)) {
      problems.push({ code: CODE_WITHOUT_EMAIL, message: "A one-time code goes by email, and email is not set up here, so the signers could not open this envelope. Under “Security and expiry”, choose “Signing link only”." });
    }
    return problems;
  }
  for (const signer of input.signers) {
    if (signer.email?.trim()) continue;
    if (input.deliveryMethod === "EMAIL") {
      problems.push({ code: "EMAIL_REQUIRED", message: signer.name + " needs an email address to receive the email.", recipientId: signer.id });
    } else if (signer.requiresAccessCode) {
      problems.push({ code: "ACCESS_CODE_EMAIL_REQUIRED", message: signer.name + " needs an email address to receive the access code.", recipientId: signer.id });
    }
  }
  return problems;
}
