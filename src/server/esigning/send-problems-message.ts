import { COMPANY_DELETED, DOCUMENT_CHANGED, SIGNER_UNSURE, type SendProblem } from "./find-send-problems";

const SAID_OUTRIGHT = ["EXPIRY_PASSED", COMPANY_DELETED, DOCUMENT_CHANGED, SIGNER_UNSURE];

// The main line of a refused send. Screens, approvals and agents show only this line, so a lapsed expiry date, a deleted
// company and a document that changed since it was added are said outright.
export function sendProblemsMessage(problems: readonly SendProblem[]): string {
  return problems.find((problem) => SAID_OUTRIGHT.includes(problem.code))?.message ?? "This envelope is not ready to send.";
}
