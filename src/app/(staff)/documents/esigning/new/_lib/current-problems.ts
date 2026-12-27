import { CODE_WITHOUT_EMAIL, findEmailProblems } from "@/server/esigning/find-email-problems";
import type { SendProblem } from "@/server/esigning/find-send-problems";
import type { WizardState } from "./wizard-types";

const EMAIL_CODES = ["EMAIL_REQUIRED", "ACCESS_CODE_EMAIL_REQUIRED", CODE_WITHOUT_EMAIL];

// The problem list that follows the settings on screen. The server's email codes come from the last save, so they are
// replaced by the rules for the delivery method and access setting now on screen (mailOff: where email is not set up). Other problems keep their order.
export function currentProblems(problems: SendProblem[], state: Pick<WizardState, "signers" | "delivery">, mailOff = false): SendProblem[] {
  const kept = problems.filter((problem) => !EMAIL_CODES.includes(problem.code));
  const current = findEmailProblems({
    deliveryMethod: state.delivery.method === "email" ? "EMAIL" : "SHARE_LINK",
    mailOff,
    signers: state.signers.map((signer) => ({
      id: signer.id,
      name: signer.name,
      email: signer.email,
      requiresAccessCode: state.delivery.access === "code",
    })),
  });
  return [...kept, ...current];
}
