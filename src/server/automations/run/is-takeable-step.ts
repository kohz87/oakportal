import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";

export interface StepLease {
  status: string;
  availableAt: Date;
  leaseExpiresAt: Date | null;
  attempts: number;
}

// The in-memory twin of takeableStepWhere: a step may be claimed when it is waiting or due for another try, or when its worker's lease ran out
// and tries are left. takeable-step-where.test.ts checks the two agree.
export function isTakeableStep(step: StepLease, now: Date): boolean {
  if ((step.status === "PENDING" || step.status === "FAILED_RETRYABLE") && step.availableAt.getTime() <= now.getTime()) return true;
  return step.status === "PROCESSING" && step.leaseExpiresAt !== null && step.leaseExpiresAt.getTime() < now.getTime() && step.attempts < STEP_MAX_ATTEMPTS;
}
