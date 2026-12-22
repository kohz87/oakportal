import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";
import { stepBackoffMs } from "./step-backoff-ms";

export interface StepFailureOutcome {
  status: "FAILED_RETRYABLE" | "NEEDS_ATTENTION";
  availableAt: Date;
}

// What a failed try does to the step: a permanent error, or the last allowed try, sends it to a person at once. Anything else waits its turn.
export function stepFailureOutcome(input: { attempts: number; permanent: boolean; now: Date }): StepFailureOutcome {
  if (input.permanent || input.attempts >= STEP_MAX_ATTEMPTS) return { status: "NEEDS_ATTENTION", availableAt: input.now };
  return { status: "FAILED_RETRYABLE", availableAt: new Date(input.now.getTime() + stepBackoffMs(input.attempts)) };
}
