import { isPostpaidTrigger } from "../postpaid/is-postpaid-trigger";
import { coverageIssue } from "./coverage-issue";
import type { CoverageFeeLine, CoverageIssue, CoverageService } from "./coverage-types";

// The problems with one active fee line: its schedule or filing trigger, and an amount of zero on a fixed fee that is not marked included.
export function lineCoverageIssues(service: CoverageService, line: CoverageFeeLine): CoverageIssue[] {
  const found: CoverageIssue[] = [];
  if (line.billingTiming === "POSTPAID") {
    if (!isPostpaidTrigger(line.postpaidTrigger)) found.push(coverageIssue(service, line.id, "MISSING_SCHEDULE_PARAMETER"));
  } else {
    if (line.billingFrequency === "CUSTOM") found.push(coverageIssue(service, line.id, "INVALID_CUSTOM_SCHEDULE"));
    else if (!line.billingStartDate) found.push(coverageIssue(service, line.id, "MISSING_START_DATE"));
  }
  if (line.amountCents === BigInt(0) && line.tieredPricing == null && !line.isIncluded) found.push(coverageIssue(service, line.id, "INVALID_AMOUNT_OR_CURRENCY"));
  return found;
}
