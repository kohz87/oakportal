// Field keys of the billing proposals. Each field is accepted or refused on its own; an operation needs the fields it names
// (a defer needs both the new date and its reason). The "billing." prefix is what keeps these out of bulk accept.
export const BILLING_QUANTITY_KEY = "billing.quantity";
export const BILLING_DEFER_DATE_KEY = "billing.deferTo";
export const BILLING_DEFER_REASON_KEY = "billing.deferReason";
export const BILLING_REOPEN_KEY = "billing.reopen";
export const BILLING_WAIVE_REASON_KEY = "billing.waiveReason";
