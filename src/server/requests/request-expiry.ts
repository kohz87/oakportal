import { DAY_MS } from "@/lib/time/ms-constants";
const EXPIRY_GRACE_DAYS = 30;

// When a request link expires: 30 days after the later of the due date and the moment it is created or sent.
// A request with no due date therefore lasts 30 days from sending; a late send never starts out expired.
export function requestExpiresAt(dueDate: Date | null, from: Date): Date {
  const base = dueDate && dueDate.getTime() > from.getTime() ? dueDate : from;
  return new Date(base.getTime() + EXPIRY_GRACE_DAYS * DAY_MS);
}
