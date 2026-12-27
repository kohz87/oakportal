import { nameKeys } from "./name-keys";

// Whether two names are the same name (nameKeys). It says nothing about whether they are one person: groupSamePerson does.
export function isSameName(a: string, b: string): boolean {
  const own = nameKeys(a);
  return nameKeys(b).some((key) => own.includes(key));
}
