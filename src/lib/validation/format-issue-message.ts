import { TIME_MESSAGE } from "@/lib/time/time-message";
import { REAL_DATE_MESSAGE } from "./date-message";
import { validSubjectMessage } from "./valid-subject-message";

// The line for a value that is not in the expected format (email, web address, date, id).
export function formatIssueMessage(format: string, path: readonly PropertyKey[]): string {
  if (format === "email") return "Enter a valid email address.";
  if (format === "url") return "Enter a valid web address.";
  if (format === "date") return REAL_DATE_MESSAGE;
  if (format === "time") return TIME_MESSAGE;
  if (format === "datetime") return "Enter a real date and time, like 15 Mar 2027 14:30.";
  if (format === "uuid" || format === "guid" || format.startsWith("cuid") || format === "nanoid") return "Choose an option.";
  return validSubjectMessage(path);
}
