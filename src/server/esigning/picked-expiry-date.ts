import { ValidationError } from "@/lib/errors";

// 23:59 Singapore time (UTC+8) on the given YYYY-MM-DD day; an impossible day such as 31 February is refused.
export function pickedExpiryDate(date: string): Date {
  const value = new Date(date + "T23:59:00+08:00");
  if (Number.isNaN(value.getTime())) throw new ValidationError("Enter a date.");
  const dayInSingapore = new Date(value.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (dayInSingapore !== date) throw new ValidationError("Enter a date.");
  return value;
}
