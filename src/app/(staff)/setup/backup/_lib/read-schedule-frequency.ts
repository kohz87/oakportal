import { ValidationError } from "@/lib/errors";

// Reads How often from the schedule form: OFF, DAILY or WEEKLY. A missing or unknown value is refused with a field error,
// so a stale form or another caller can never switch the schedule on by leaving the field out.
export function readScheduleFrequency(value: FormDataEntryValue | null): { enabled: boolean; frequency: "DAILY" | "WEEKLY" } {
  if (value === "OFF") return { enabled: false, frequency: "DAILY" };
  if (value === "DAILY" || value === "WEEKLY") return { enabled: true, frequency: value };
  throw new ValidationError("Choose how often to back up.", { frequency: ["Choose Off, Every day or Every week."] });
}
