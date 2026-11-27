import { lastPathName } from "./last-path-name";

// True when the field holds a date (its key says so): date, dueDate, startDate, deadline, createdAt, expiresOn.
// Anchored on purpose: "candidates", "update" and "expiresInDays" are not dates.
export function isDateKey(path: readonly PropertyKey[]): boolean {
  const key = lastPathName(path);
  return key !== null && /^(date|deadline)$|^due(?:[A-Z]|$)|[a-z0-9]Date$|Deadline$|[a-z]At$|^expires?(?:On|At)$/.test(key);
}
