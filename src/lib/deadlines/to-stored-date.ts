import { singaporeParts } from "@/lib/time/singapore-parts";

// The stored value of an instant's Singapore calendar day: UTC midnight of that day (the @db.Date convention).
export function toStoredDate(instant: Date): Date {
  const p = singaporeParts(instant);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}
