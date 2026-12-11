import type { DeadlineStatus } from "./parse-deadline-search";

// The words for each deadline status on screen (the Status select, its chip and the empty-state words).
export const STATUS_LABELS: Record<DeadlineStatus, string> = { OPEN: "Open", COMPLETED: "Filed", WAIVED: "Waived", CANCELLED: "Cancelled" };
