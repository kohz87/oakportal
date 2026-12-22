import type { Prisma } from "@/generated/prisma/client";
import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";

// The step runs a worker may take right now (isTakeableStep is its in-memory twin; takeable-step-where.test.ts checks they agree).
// findDueStepIds repeats this rule in SQL, together with the "earlier steps succeeded" rule, which reads another row
// (tests/integration/automation-due-steps.test.ts checks the SQL against isTakeableStep).
export function takeableStepWhere(now: Date): Prisma.AutomationStepRunWhereInput {
  return {
    OR: [
      { status: { in: ["PENDING", "FAILED_RETRYABLE"] }, availableAt: { lte: now } },
      { status: "PROCESSING", leaseExpiresAt: { lt: now }, attempts: { lt: STEP_MAX_ATTEMPTS } },
    ],
  };
}
