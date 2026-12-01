import { PERSON_INCLUDE_KEY } from "./person-include-key";

// The people who stay in a section's list: the ones ticked, or everyone when no one is ticked.
export function includedPeople<T extends { key: string }>(people: readonly T[], answers: Readonly<Record<string, Readonly<Record<string, string>>>> | undefined): T[] {
  const ticked = people.filter((person) => answers?.[person.key]?.[PERSON_INCLUDE_KEY] === "yes");
  return ticked.length > 0 ? ticked : [...people];
}
