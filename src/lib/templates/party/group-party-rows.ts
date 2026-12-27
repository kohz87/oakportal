import { groupSamePerson } from "@/lib/contacts/group-same-person";
import type { PartyRow } from "./party-types";

type Row = Pick<PartyRow, "id" | "source" | "contactId" | "name" | "numberKey" | "contactName" | "contactNumberKey" | "person">;

// The rows that are one person (groupSamePerson; by person where that is known, whoseRows), under the key that person is picked by: "contact:<id>", else "officer:<id>" or "shareholder:<id>" of the first row of
// the group.
export function groupPartyRows<T extends Row>(rows: readonly T[]): { key: string; rows: T[] }[] {
  const known = new Map<string, T[]>();
  for (const row of rows) if (row.person) known.set(row.person, [...(known.get(row.person) ?? []), row]);
  const groups = known.size > 0 ? [...known.values()] : groupSamePerson(rows);
  return groups.map((group) => {
    const first = group[0]!;
    const contactId = group.find((row) => row.contactId)?.contactId;
    const key = contactId ? "contact:" + contactId : (first.source === "officers" ? "officer" : "shareholder") + ":" + first.id;
    return { key, rows: group };
  });
}
