import { lastPathName } from "./last-path-name";

// True when the field is picked from a list rather than typed (its key ends in Id or Ids).
export function isPickedKey(path: readonly PropertyKey[]): boolean {
  const key = lastPathName(path);
  return key !== null && /[a-z]Ids?$/.test(key);
}
