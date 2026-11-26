import type { BillingCoverageIssueType } from "@/generated/prisma/client";

// Identifies one problem on one service (and fee line). Stable across runs so an issue is updated, not duplicated.
export function coverageIssueKey(type: BillingCoverageIssueType, feeLineId: string | null): string {
  return type + ":" + (feeLineId ?? "service");
}
