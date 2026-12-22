import { AUTOMATION_LEASE_MS } from "./automation-run-constants";

// The fields a worker writes when it takes a step (the attempt counter is incremented by the caller). The claimToken must be
// present on every later write, so a worker whose lease was taken over cannot record over the new one. A "needs a company" mark left by an
// earlier try is cleared: the step raises it again if it still needs one.
export function stepClaimFields(now: Date, claimToken: string): { status: "PROCESSING"; claimToken: string; leaseExpiresAt: Date; startedAt: Date; needsInput: null } {
  return { status: "PROCESSING", claimToken, leaseExpiresAt: new Date(now.getTime() + AUTOMATION_LEASE_MS), startedAt: now, needsInput: null };
}
