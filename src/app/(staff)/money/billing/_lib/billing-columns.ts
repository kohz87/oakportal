import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export const BILLING_TABLE_ID = "billing-occurrences-v2";

// The columns the table can show, in the mockup's order. Company, status and the amount always stay on.
export const BILLING_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "timingLabel", label: "Timing" },
  { key: "companyName", label: "Company", required: true },
  { key: "familyName", label: "Family" },
  { key: "serviceName", label: "Service" },
  { key: "feeDescription", label: "Fee line" },
  { key: "periodLabel", label: "Period" },
  { key: "expectedLabel", label: "Expected" },
  { key: "amountLabel", label: "Amount", required: true },
  { key: "statusLabel", label: "Status", required: true },
  { key: "billedLabel", label: "Billed date" },
  { key: "actions", label: "", required: true },
];

export const BILLING_DEFAULT_COLUMNS = ["timingLabel", "companyName", "serviceName", "feeDescription", "expectedLabel", "amountLabel", "statusLabel"];
