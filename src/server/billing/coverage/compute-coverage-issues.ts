
import { coverageIssue } from "./coverage-issue";
import { lineCoverageIssues } from "./line-coverage-issues";
import type { CoverageIssue, CoverageService } from "./coverage-types";

export type { CoverageFeeLine, CoverageIssue, CoverageService } from "./coverage-types";

// What is wrong with the billing setup of one service. Only active services are checked; a service whose
// billing is NOT_REQUIRED has no issues. Pure: the caller loads the rows and stores the result.
export function computeCoverageIssues(service: CoverageService): CoverageIssue[] {
  if (service.status !== "ACTIVE") return [];
  if (service.billingDisposition === "NOT_REQUIRED") return [];
  const active = service.feeLines.filter((line) => line.isActive);
  const found: CoverageIssue[] = [];
  if (active.length === 0) found.push(coverageIssue(service, null, "MISSING_FEE_LINES"));
  if (service.billingDisposition === "UNREVIEWED") found.push(coverageIssue(service, null, "MISSING_DISPOSITION"));
  for (const line of active) found.push(...lineCoverageIssues(service, line));
  return found;
}
