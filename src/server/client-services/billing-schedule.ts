// Whether a service has a billing schedule: SCHEDULED when it has an active fee line, NOT_REQUIRED when it is marked as
// not billed, otherwise NONE (the roster shows a red "No schedule" pill).
export type BillingSchedule = "SCHEDULED" | "NONE" | "NOT_REQUIRED";

export function billingScheduleOf(hasFeeLine: boolean, billingDisposition: string): BillingSchedule {
  if (hasFeeLine) return "SCHEDULED";
  return billingDisposition === "NOT_REQUIRED" ? "NOT_REQUIRED" : "NONE";
}
