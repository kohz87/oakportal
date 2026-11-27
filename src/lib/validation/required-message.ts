import { isDateKey } from "./is-date-key";
import { isPickedKey } from "./is-picked-key";
import { issueSubject } from "./issue-subject";
import { withArticle } from "./with-article";

// The line for a field that was left empty: "Enter a name.", "Enter a date." or "Choose a company.".
export function requiredMessage(path: readonly PropertyKey[]): string {
  const subject = issueSubject(path);
  if (isDateKey(path)) return "Enter a date.";
  if (isPickedKey(path)) return subject ? "Choose " + withArticle(subject) + "." : "Choose an option.";
  return subject ? "Enter " + withArticle(subject) + "." : "Enter a value.";
}
