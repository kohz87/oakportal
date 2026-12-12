// What one signer still lacks before the envelope can be sent. An empty list means ready.
import type { SendProblem } from "../actions/send-problem";
import { signerFieldSummary } from "./signer-field-summary";
import type { WizardField } from "./wizard-types";

const EMAIL_CODES = ["EMAIL_REQUIRED", "ACCESS_CODE_EMAIL_REQUIRED"];

export function signerReadiness(signerId: string, fields: readonly WizardField[], problems: readonly SendProblem[]): string[] {
  const lines: string[] = [];
  if (!signerFieldSummary(fields, signerId).hasSignature) lines.push("Needs a signature field");
  const mine = problems.filter((problem) => problem.recipientId === signerId);
  if (mine.some((problem) => EMAIL_CODES.includes(problem.code))) lines.push("Needs an email address");
  for (const problem of mine) {
    if (problem.code !== "SIGNATURE_MISSING" && !EMAIL_CODES.includes(problem.code)) lines.push(problem.message);
  }
  return [...new Set(lines)];
}
