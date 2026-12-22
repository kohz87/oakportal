// The plain-words outcome of a run, for the run history and the run detail. Pure: a run's stored status and its skip reason.
export type RunOutcomeKey = "done" | "skipped-conditions" | "skipped-caused" | "attention" | "dismissed" | "running";

export interface RunOutcome {
  key: RunOutcomeKey;
  label: string;
  // "red" for work a person must look at, "green" for done, "grey" otherwise. Matches the Pill tones.
  tone: "green" | "red" | "grey" | "amber";
}

export function runOutcome(status: string, skipReason: string | null): RunOutcome {
  if (status === "SUCCEEDED") return { key: "done", label: "Done", tone: "green" };
  if (status === "NEEDS_ATTENTION") return { key: "attention", label: "Needs attention", tone: "red" };
  if (status === "DISMISSED") return { key: "dismissed", label: "Dismissed", tone: "grey" };
  if (status === "SKIPPED") {
    if (skipReason !== null && skipReason.startsWith("Caused by")) return { key: "skipped-caused", label: "Skipped: caused by an automation", tone: "grey" };
    return { key: "skipped-conditions", label: "Skipped: conditions not met", tone: "grey" };
  }
  return { key: "running", label: "Running", tone: "amber" };
}
