// The columns of the Services table that sort it (the table's column keys, so also the ?sort= values). Warnings and Billing do not sort.
export const SERVICE_SORT_KEYS = ["company", "family", "service", "status", "cadence", "next", "start"] as const;
