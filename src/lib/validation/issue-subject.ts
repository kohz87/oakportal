import { lastPathName } from "./last-path-name";

// The plain-words name of the field an issue is about, taken from the last named step of its path.
// "companyId" becomes "company", "dueDate" becomes "due date". Empty when the path has no name.
export function issueSubject(path: readonly PropertyKey[]): string {
  const key = lastPathName(path);
  // A key that is not a plain field name (a record key a person typed) is never put into a message.
  if (!key || !/^[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(key)) return "";
  return key
    .replace(/Ids?$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
}
