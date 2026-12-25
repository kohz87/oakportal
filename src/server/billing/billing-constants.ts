import type { BillingFrequency, BillingTiming, BillingOccurrenceStatus, BillingCoverageIssueType } from "@/generated/prisma/client";

// Status tabs on the billing screen. "open" is the OPEN status. Upcoming, Due and Overdue are date slices of the open
// rows (CONTRACTS §8c), judged on the occurrence's expected date against today in Singapore.
export const BILLING_STATUS_TABS = ["open", "billed", "waived", "upcoming", "due", "overdue", "cancelled", "all"] as const;
export type BillingStatusTab = (typeof BILLING_STATUS_TABS)[number];

export const BILLING_TAB_LABELS: Record<BillingStatusTab, string> = {
  open: "Open",
  upcoming: "Upcoming",
  due: "Due",
  overdue: "Overdue",
  billed: "Billed",
  waived: "Waived",
  cancelled: "Cancelled",
  all: "All",
};

// Open rows dated today up to this many days ahead are Due; later ones are Upcoming.
export const BILLING_DUE_WINDOW_DAYS = 14;

export const BILLING_FREQUENCY_LABELS: Record<BillingFrequency, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  SEMI_ANNUALLY: "Half-yearly",
  ANNUALLY: "Annual",
  ONE_TIME: "One time",
  CUSTOM: "Custom",
};

export const CUSTOM_PREPAID_MESSAGE = "Choose a fixed cadence for prepaid fees";

// Months between two billing periods for each fixed cadence.
export const CADENCE_MONTHS: Partial<Record<BillingFrequency, number>> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMI_ANNUALLY: 6,
  ANNUALLY: 12,
};

export const POSTPAID_TRIGGERS = ["SG_ECI_FILED", "SG_FORM_C_FILED", "SG_ECI_OR_FORM_C_FILED"] as const;
export type PostpaidTrigger = (typeof POSTPAID_TRIGGERS)[number];

export const POSTPAID_TRIGGER_LABELS: Record<PostpaidTrigger, string> = {
  SG_ECI_FILED: "ECI filed",
  SG_FORM_C_FILED: "Form C filed",
  SG_ECI_OR_FORM_C_FILED: "ECI or Form C filed, whichever is first",
};

// Obligation codes whose COMPLETED status (filed) raises a postpaid bill, once per year of assessment.
export const POSTPAID_TRIGGER_OBLIGATIONS: Record<PostpaidTrigger, readonly string[]> = {
  SG_ECI_FILED: ["SG_ECI"],
  SG_FORM_C_FILED: ["SG_FORM_C"],
  SG_ECI_OR_FORM_C_FILED: ["SG_ECI", "SG_FORM_C"],
};

export const POSTPAID_SCHEDULE_ENTRY_KEY = "postpaid";
export const PREPAID_SCHEDULE_ENTRY_KEY = "";
export const POSTPAID_GENERATION_PREFIX = "postpaid-";
export const SCHEDULE_GENERATION_PREFIX = "schedule-";

export const TIMING_LABELS: Record<BillingTiming, string> = {
  PREPAID: "In advance",
  POSTPAID: "On completion",
};

// The label of an open row, by its date slice. Only open rows have one.
export const TIMING_STATE_LABELS = {
  UPCOMING: "Upcoming",
  DUE: "Due",
  OVERDUE: "Overdue",
} as const;

export const OCCURRENCE_STATUS_LABELS: Record<BillingOccurrenceStatus, string> = {
  OPEN: "Open",
  BILLED: "Billed",
  WAIVED: "Waived",
  CANCELLED: "Cancelled",
};

export const COVERAGE_ISSUE_LABELS: Record<BillingCoverageIssueType, string> = {
  MISSING_DISPOSITION: "Billing not reviewed",
  MISSING_FEE_LINES: "No fee line",
  MISSING_START_DATE: "No billing start date",
  INVALID_CUSTOM_SCHEDULE: "Custom schedule not supported",
  MISSING_SCHEDULE_PARAMETER: "Postpaid fee has no filing trigger",
  OCCURRENCE_GAP: "Occurrence gap",
  INVALID_AMOUNT_OR_CURRENCY: "Amount is zero",
};
