import type { PersonRecord } from "./group-same-person";

// Whether the ID numbers recorded of one person and of another, their own or their contact's, are known to differ: each has one and they share none.
export function haveOtherNumbers(one: readonly PersonRecord[], other: readonly PersonRecord[]): boolean {
  const numbersOf = (records: readonly PersonRecord[]) => records.flatMap(({ contactId, numberKey, contactNumberKey }) => [numberKey, contactId ? contactNumberKey : null].flatMap((number) => number ?? []));
  const [own, others] = [numbersOf(one), numbersOf(other)];
  return own.length > 0 && others.length > 0 && !others.some((number) => own.includes(number));
}
