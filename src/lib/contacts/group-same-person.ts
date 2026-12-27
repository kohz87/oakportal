import { nameKeys } from "./name-keys";

/** Whose a record is. numberKey: what its ID number is compared by, null for none and for one that says nothing (idNumberKey). contactName, contactNumberKey: those of the contact it is linked to. */
export interface PersonRecord {
  contactId: string | null;
  name: string;
  numberKey: string | null;
  contactName?: string | null;
  contactNumberKey?: string | null;
}

// The one rule of who is who, for every list, paper, email and signer: records are one person only by the same contact, or by the same ID number under the same name (nameKeys). Never by a name alone, and one number under two names joins nobody.
// A record without a contact belongs to the contact that has its number and its name, here or in its own record; where two contacts have them nobody can say which, so to neither. Two contacts are never one person. Input order is kept inside
// each group, and the groups come in the order of their first record.
export function groupSamePerson<T extends PersonRecord>(records: readonly T[]): T[][] {
  // The records without a contact that have one number and one name, and what each contact is known by.
  const people: { number: string; names: string[]; members: T[] }[] = [];
  const known: { contactId: string; number: string; names: string[] }[] = [];
  for (const record of records) {
    const { contactId, name, numberKey, contactName, contactNumberKey } = record;
    if (contactId) {
      for (const number of [numberKey, contactNumberKey]) if (number) known.push({ contactId, number, names: [name, contactName].flatMap(nameKeys) });
      continue;
    }
    const names = nameKeys(name);
    if (!numberKey || names.length === 0) continue;
    const near = people.filter((one) => one.number === numberKey && one.names.some((key) => names.includes(key)));
    const whole = { number: numberKey, names: [...near.flatMap((one) => one.names), ...names], members: [...near.flatMap((one) => one.members), record] };
    for (const one of near) people.splice(people.indexOf(one), 1);
    people.push(whole);
  }
  const groups = new Map<unknown, T[]>();
  for (const record of records) {
    const own = people.find(({ members }) => members.includes(record));
    const [holder, another] = new Set(own ? known.filter(({ number, names }) => number === own.number && names.some((key) => own.names.includes(key))).map(({ contactId }) => contactId) : []);
    const key = record.contactId || (another === undefined ? holder : undefined) || own || record;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.values()];
}
