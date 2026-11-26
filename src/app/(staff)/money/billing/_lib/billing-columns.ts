import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export const BILLING_TABLE_ID = "billing-occurrences";

// The columns the table can show. Company, status and the amount always stay on.
export const BILLING_COLUMN_OPTIONS: ColumnOption[] = [
  { key: "companyName", label: "Company", required: true },
  { key: "serviceName", label: "Service" },
  { key: "familyName", label: "Family" },
  { key: "feeDescription", label: "Fee line" },
  { key: "timingLabel", label: "Timing" },
  { key: "periodLabel", label: "Period" },
  { key: "expectedLabel", label: "Expected" },
  { key: "amountLabel", label: "Amount", required: true },
  { key: "statusLabel", label: "Status", required: true },
  { key: "billedLabel", label: "Billed date" },
];

export const BILLING_DEFAULT_COLUMNS = ["companyName", "serviceName", "feeDescription", "timingLabel", "expectedLabel", "amountLabel", "statusLabel"];
