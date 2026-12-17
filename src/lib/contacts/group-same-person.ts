export interface PersonRecord {
  contactId: string | null;
  idNumberHash: string | null;
  name: string;
}

// Groups the records that are one person. Same contact record, then same ID number, then (when neither exists) same name: such a record joins the
// one contact record of that name, else the others like it. Where two contacts share the name it joins neither. Blank names are never grouped.
// Input order is kept inside each group, and the groups come in the order of their first record.
export function groupSamePerson<T extends PersonRecord>(records: readonly T[]): T[][] {
  type Entry = { index: number; record: T };
  // Names compare without case, outer spaces or a double space.
  const nameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
  const groups: Entry[][] = [];
  const byContact = new Map<string, Entry[]>();
  records.forEach((record, index) => {
    if (record.contactId === null) return;
    let group = byContact.get(record.contactId);
    if (!group) {
      group = [];
      byContact.set(record.contactId, group);
      groups.push(group);
    }
    group.push({ index, record });
  });
  // A record with no contact joins the first group already holding its ID number; otherwise it starts one with the others of that number.
  records.forEach((record, index) => {
    if (record.contactId !== null || record.idNumberHash === null) return;
    const holding = groups.find((group) => group.some((other) => other.record.idNumberHash === record.idNumberHash));
    if (holding) holding.push({ index, record });
    else groups.push([{ index, record }]);
  });
  // Records with neither a contact nor an ID number are grouped by name: with the one contact of that name, else among themselves.
  const byName = new Map<string, Entry[]>();
  records.forEach((record, index) => {
    if (record.contactId !== null || record.idNumberHash !== null) return;
    const key = nameKey(record.name);
    if (key === "") {
      groups.push([{ index, record }]);
      return;
    }
    const named = [...byContact.values()].filter((other) => other.some((entry) => entry.record.contactId !== null && nameKey(entry.record.name) === key));
    if (named.length === 1) {
      named[0]!.push({ index, record });
      return;
    }
    let group = byName.get(key);
    if (!group) {
      group = [];
      byName.set(key, group);
      groups.push(group);
    }
    group.push({ index, record });
  });
  return groups
    .map((group) => group.sort((a, b) => a.index - b.index))
    .sort((a, b) => a[0]!.index - b[0]!.index)
    .map((group) => group.map((entry) => entry.record));
}
