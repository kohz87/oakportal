export const SCHEDULE_REPLACED_REASON = "Schedule replaced";
export const ORPHAN_REASON = "No longer billable: the fee line or service ended";
export const PAUSED_REASON = "Service paused";
export const NOT_REQUIRED_REASON = "Billing not required for this service";

// Cancellation reasons the generator itself writes. A row cancelled for one of these comes back to open when the
// schedule calls for it again (a reverted fee-line change, a resumed service). Rows cancelled by a person never do.
export const SYSTEM_CANCELLATION_REASONS = [SCHEDULE_REPLACED_REASON, ORPHAN_REASON, PAUSED_REASON, NOT_REQUIRED_REASON];
