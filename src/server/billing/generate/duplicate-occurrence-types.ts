// One live (not cancelled) row as the duplicate check sees it.
export type DuplicateCandidate = {
  id: string;
  workspaceId: string;
  feeLineId: string;
  billingPeriodKey: string;
  generationKey: string;
  scheduleEntryKey: string;
  status: "OPEN" | "BILLED" | "WAIVED" | "CANCELLED";
  dateKey: string;
  amountCents: string;
  currency: string;
  dateOverridden: boolean;
  valueOverridden: boolean;
};

// Two or more live rows of one fee line and period, whatever their status, date or amount.
export type DuplicateGroup = { workspaceId: string; feeLineId: string; billingPeriodKey: string; rows: DuplicateCandidate[] };

export type DuplicateSkipReason =
  | "BESIDE_BILLED"
  | "BESIDE_WAIVED"
  | "POSTPAID"
  | "OVERRIDDEN"
  | "DIFFERENT_DATE"
  | "DIFFERENT_AMOUNT"
  | "NO_CURRENT_ROW"
  | "MULTIPLE_CURRENT";

// What the repair does with a group: keep one row and cancel the rest, or leave it for a person.
export type DuplicateResolution =
  | { action: "cancel"; keepId: string; cancelIds: string[] }
  | { action: "skip"; reason: DuplicateSkipReason; ids: string[] };
