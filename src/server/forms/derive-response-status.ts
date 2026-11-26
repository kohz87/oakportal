export type ResponseStatus = "New" | "Sent to intake" | "Reviewed" | "Flagged";

// The status word shown on a response. Reviewing wins over flags, and flags win over having gone to intake.
export function deriveResponseStatus(input: { reviewed: boolean; flagged: boolean; sentToIntake: boolean }): ResponseStatus {
  if (input.reviewed) return "Reviewed";
  if (input.flagged) return "Flagged";
  if (input.sentToIntake) return "Sent to intake";
  return "New";
}
