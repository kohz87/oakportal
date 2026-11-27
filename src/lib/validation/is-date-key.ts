import { lastPathName } from "./last-path-name";

// True when the field holds a date (its key says so).
export function isDateKey(path: readonly PropertyKey[]): boolean {
  const key = lastPathName(path);
  return key !== null && /date|deadline|^due|expir|[a-z]At$/i.test(key);
}
