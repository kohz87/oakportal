export type RunOutcome = "RUNNING" | "SUCCEEDED" | "NEEDS_ATTENTION" | "DISMISSED";

// A run follows its steps: a dismissed step closes the run as dismissed (DECISIONS 18); else any step needing a person makes the run need attention; all succeeded makes it succeeded; otherwise it is still running.
export function runStatusFromSteps(stepStatuses: readonly string[]): RunOutcome {
  if (stepStatuses.includes("DISMISSED")) return "DISMISSED";
  if (stepStatuses.includes("NEEDS_ATTENTION")) return "NEEDS_ATTENTION";
  if (stepStatuses.length > 0 && stepStatuses.every((status) => status === "SUCCEEDED")) return "SUCCEEDED";
  return "RUNNING";
}
