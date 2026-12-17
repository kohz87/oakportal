import type { PartyRow } from "./party-types";

// The rows that are one person, under the key that person is picked by: rows are grouped by contact, else by ID-number hash, else by
// name (for unlinked rows). The key is "contact:<id>", else "officer:<id>" or "shareholder:<id>" of the first row of the group.
export function groupPartyRows<T extends Pick<PartyRow, "id" | "source" | "contactId" | "idNumberHash" | "name">>(rows: readonly T[]): { key: string; rows: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const groupKey = row.contactId
      ? "contact:" + row.contactId
      : row.idNumberHash
        ? "hash:" + row.idNumberHash
        : "name:" + row.name.trim().toLowerCase();
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), row]);
  }
  return [...groups.values()].map((group) => {
    const first = group[0]!;
    const key = first.contactId ? "contact:" + first.contactId : (first.source === "officers" ? "officer" : "shareholder") + ":" + first.id;
    return { key, rows: group };
  });
}
