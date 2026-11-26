import { ValidationError } from "@/lib/errors";

export function invalidDateOnlyError(value: string): ValidationError {
  return new ValidationError("Expected a real Gregorian date in YYYY-MM-DD format", { date: [value] });
}
