import { ValidationError } from "@/lib/errors";

export function assertBusinessDayOrdinal(ordinal: number): void {
  if (!Number.isSafeInteger(ordinal) || ordinal < 1 || ordinal > 31) {
    throw new ValidationError("Business-day ordinal must be between 1 and 31", { ordinal: [String(ordinal)] });
  }
}
