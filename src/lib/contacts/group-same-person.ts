/** Whose a record is. contactIdNumberHash: the ID number of the contact it is linked to, where the contact has one of its own. */
export interface PersonRecord {
  contactId: string | null;
  idNumberHash: string | null;
  contactIdNumberHash?: string | null;
}

// The one rule of who is who, for every list, paper, email and signer: records are one person only by the same contact or the same ID number. Never by a name: whoever is recorded by name only stands by themselves. A record without a contact
// belongs to the contact that has its number, here or in its own record; where two contacts have it nobody can say which, so to neither. Two contacts are never one person. Input order is kept inside each group, and
// the groups come in the order of their first record.
export function groupSamePerson<T extends PersonRecord>(records: readonly T[]): T[][] {
  const holders = new Map<string, Set<string>>();
  for (const { contactId, idNumberHash, contactIdNumberHash } of records) {
    if (!contactId) continue;
    for (const number of [idNumberHash, contactIdNumberHash]) if (number) holders.set(number, (holders.get(number) ?? new Set()).add(contactId));
  }
  const groups = new Map<string, T[]>();
  records.forEach((record, index) => {
    const { contactId, idNumberHash } = record;
    const [holder, another] = idNumberHash ? (holders.get(idNumberHash) ?? []) : [];
    const contact = contactId || (another === undefined ? holder : undefined);
    const key = contact ? "contact:" + contact : idNumberHash ? "number:" + idNumberHash : "alone:" + index;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });
  return [...groups.values()];
}
