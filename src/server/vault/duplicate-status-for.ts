import type { DuplicateAction, DuplicateStatus } from "@/generated/prisma/client";

// The duplicate state a decision leaves the document in. A confirmed copy stays CONFIRMED; the others are rejected.
export function duplicateStatusFor(decision: DuplicateAction): DuplicateStatus {
  return decision === "CONFIRM_DUPLICATE" ? "CONFIRMED" : "REJECTED";
}
