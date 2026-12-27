import { NEW_PERSON } from "./new-person-mark";

// Whether this key is of somebody no record knows: only their name and details as they were typed in one document.
export function isNewPerson(key: string): boolean {
  return key.startsWith(NEW_PERSON) && /^[a-z0-9]{1,40}$/.test(key.slice(NEW_PERSON.length));
}
