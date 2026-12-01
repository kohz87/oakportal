// The columns of the billing table that sort it (the table's column keys, so also the ?sort= values).
export const BILLING_SORT_KEYS = ["timingLabel", "companyName", "familyName", "serviceName", "feeDescription", "periodLabel", "expectedLabel", "amountLabel", "statusLabel", "billedLabel"] as const;

export const BILLING_PAGE_SIZE = 50;
