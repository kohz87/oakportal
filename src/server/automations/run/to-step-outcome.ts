import type { StepOutcome } from "./step-outcome";

// Maps the needs-attention write to the outcome a step reports: "done" means the step is now at Needs attention.
export function toStepOutcome(result: "done" | "lost"): StepOutcome {
  return result === "done" ? "attention" : "lost";
}
