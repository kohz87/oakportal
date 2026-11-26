import type { BillingCoverageIssueType } from "@/generated/prisma/client";

export function coverageIssueMessage(type: BillingCoverageIssueType): string {
  switch (type) {
    case "MISSING_FEE_LINES":
      return "This service has no active fee line, so its work is not billed.";
    case "MISSING_DISPOSITION":
      return "Billing for this service has not been reviewed yet.";
    case "MISSING_START_DATE":
      return "A fee line has no billing start date, so no occurrences can be made.";
    case "INVALID_CUSTOM_SCHEDULE":
      return "A prepaid fee line uses a custom cadence, which has no fixed interval.";
    case "MISSING_SCHEDULE_PARAMETER":
      return "A postpaid fee line has no filing that raises its bill.";
    case "INVALID_AMOUNT_OR_CURRENCY":
      return "A fixed fee line has an amount of zero.";
    default:
      return "Billing needs attention.";
  }
}
