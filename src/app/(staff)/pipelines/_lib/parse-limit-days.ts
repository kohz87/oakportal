import { ValidationError } from "@/lib/errors";

// Reads the "Time limit (days)" field: blank means no limit, otherwise a whole number of days from 1 to 365.
export function parseLimitDays(raw: string | null | undefined): number | null {
  const text = (raw ?? "").trim();
  if (text === "") return null;
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > 365) {
    throw new ValidationError("The limit is a whole number of days from 1 to 365.", {
      limitDays: ["Use a whole number of days from 1 to 365, or leave it blank."],
    });
  }
  return value;
}
