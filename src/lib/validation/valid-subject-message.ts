import { issueSubject } from "./issue-subject";

// "Enter a valid due date." for a field whose value is not acceptable; generic when the path has no name.
export function validSubjectMessage(path: readonly PropertyKey[]): string {
  const subject = issueSubject(path);
  return subject ? "Enter a valid " + subject + "." : "Enter a valid value.";
}
