import { validSubjectMessage } from "./valid-subject-message";

// The line for a value that is not in the expected format (email, web address, date, id).
export function formatIssueMessage(format: string, path: readonly PropertyKey[]): string {
  if (format === "email") return "Enter a valid email address.";
  if (format === "url") return "Enter a valid web address.";
  if (format === "date" || format === "datetime" || format === "time") return "Enter a valid date.";
  if (format === "uuid" || format === "guid" || format.startsWith("cuid") || format === "nanoid") return "Choose an option.";
  return validSubjectMessage(path);
}
