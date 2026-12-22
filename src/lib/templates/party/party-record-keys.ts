import type { PartyRow } from "./party-types";

// The keys of the posts and holdings themselves ("officer:<id>", "shareholder:<id>"), whoever they are linked to.
export function partyRecordKeys(rows: readonly Pick<PartyRow, "id" | "source">[]): string[] {
  return rows.map((row) => (row.source === "officers" ? "officer:" : "shareholder:") + row.id);
}
