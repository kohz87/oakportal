import type { BillingStatusTab } from "./billing-constants";

export type OccurrenceDto = {
  id: string;
  companyId: string;
  companyName: string;
  clientServiceId: string;
  serviceName: string;
  familyName: string;
  feeLineId: string;
  feeDescription: string;
  timing: "PREPAID" | "POSTPAID";
  billingPeriodKey: string;
  status: "OPEN" | "BILLED" | "WAIVED" | "CANCELLED";
  // Date-only day keys (YYYY-MM-DD).
  expectedDate: string;
  calculatedDate: string;
  dateOverridden: boolean;
  dateOverrideReason: string | null;
  timingState: "UPCOMING" | "DUE" | "OVERDUE" | null;
  amountCents: number;
  currency: string;
  // Quantity-priced occurrences: the quantity entered, or null until staff enter it.
  quantity: string | null;
  isTiered: boolean;
  billedDate: string | null;
  externalReference: string | null;
  waiverReason: string | null;
  updatedAt: string;
};

export type OccurrenceListResult = {
  items: OccurrenceDto[];
  counts: Record<BillingStatusTab, number>;
};

export type OccurrenceFilter = {
  tab?: BillingStatusTab;
  q?: string;
  companyId?: string;
  from?: string;
  to?: string;
  family?: string;
};
