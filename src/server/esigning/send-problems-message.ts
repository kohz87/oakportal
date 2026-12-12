import type { SendProblem } from "./find-send-problems";

// The main line of a refused send. Screens, approvals and agents show only this line, so a lapsed expiry date is said outright.
export function sendProblemsMessage(problems: readonly SendProblem[]): string {
  return problems.find((problem) => problem.code === "EXPIRY_PASSED")?.message ?? "This envelope is not ready to send.";
}
