import type { BillingCoverageIssueType } from "@/generated/prisma/client";
import { coverageIssueKey } from "./coverage-issue-key";
import type { CoverageIssue, CoverageService } from "./coverage-types";

// One coverage problem on a service, with its severity and stable key.
export function coverageIssue(service: CoverageService, feeLineId: string | null, type: BillingCoverageIssueType): CoverageIssue {
  return {
    clientServiceId: service.id,
    companyId: service.companyId,
    feeLineId,
    type,
    severity: type === "MISSING_DISPOSITION" ? "WARNING" : "ERROR",
    issueKey: coverageIssueKey(type, feeLineId),
  };
}
