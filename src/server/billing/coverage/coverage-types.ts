import type {
  BillingCoverageIssueSeverity,
  BillingCoverageIssueType,
  BillingDisposition,
  BillingFrequency,
  BillingTiming,
  ClientServiceStatus,
} from "@/generated/prisma/client";

export type CoverageFeeLine = {
  id: string;
  isActive: boolean;
  billingTiming: BillingTiming;
  billingFrequency: BillingFrequency;
  billingStartDate: string | null;
  postpaidTrigger: string | null;
  amountCents: bigint;
  tieredPricing: unknown;
  isIncluded?: boolean;
};

export type CoverageService = {
  id: string;
  companyId: string;
  status: ClientServiceStatus;
  billingDisposition: BillingDisposition;
  feeLines: CoverageFeeLine[];
};

export type CoverageIssue = {
  clientServiceId: string;
  companyId: string;
  feeLineId: string | null;
  type: BillingCoverageIssueType;
  severity: BillingCoverageIssueSeverity;
  issueKey: string;
};
