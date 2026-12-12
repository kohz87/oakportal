import type { SendProblem } from "./find-send-problems";

// The "needs an email address" rules, worded as the send check words them. Pure and client safe, so the wizard can run it too.
// Email delivery needs an address for every signer. Otherwise a signer who must enter a one-time code needs one to receive it.
export function findEmailProblems(input: {
  deliveryMethod: "EMAIL" | "SHARE_LINK";
  signers: { id: string; name: string; email: string | null; requiresAccessCode?: boolean }[];
}): SendProblem[] {
  const problems: SendProblem[] = [];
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
