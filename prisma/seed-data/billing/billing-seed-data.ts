// Billing sample data. Made-up amounts for the mockup's services; the seeded companies are the made-up sample clients.

export type FeeTemplateSeed = {
  variant: string;
  description: string;
  defaultAmount: string;
  billingFrequency: "MONTHLY" | "ANNUALLY";
  billingTiming: "PREPAID" | "POSTPAID";
  postpaidTrigger?: "SG_FORM_C_FILED";
};

// Default fees on the three seeded catalog variants.
export const FEE_TEMPLATE_SEEDS: FeeTemplateSeed[] = [
  { variant: "CORPORATE_SECRETARIAL_SERVICES", description: "Annual corporate secretarial fee", defaultAmount: "220.00", billingFrequency: "ANNUALLY", billingTiming: "PREPAID" },
  { variant: "CORPORATE_TAX", description: "Annual corporate tax fee", defaultAmount: "1500.00", billingFrequency: "ANNUALLY", billingTiming: "POSTPAID", postpaidTrigger: "SG_FORM_C_FILED" },
  { variant: "PAYROLL_MONTHLY", description: "Monthly fee, up to 20 staff", defaultAmount: "380.00", billingFrequency: "MONTHLY", billingTiming: "PREPAID" },
];

// The one active service left without fee lines, so the coverage banner has something to show (the mockup's "No schedule").
export const UNBILLED_SERVICE_SEED = { uen: "201812345K", variant: "CORPORATE_TAX" };

// Occurrences due on or before this day are marked billed; the invoice references are sample numbers.
export const BILLED_THROUGH = "2026-02-28";
export const BILLED_DATE = "2026-03-02";

// One open occurrence is waived with this reason.
export const WAIVE_REASON = "Goodwill after a late filing (sample data)";
