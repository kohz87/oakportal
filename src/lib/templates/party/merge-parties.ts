import { groupPartyRows } from "./group-party-rows";
import type { Party, PartyRow, PartySource } from "./party-types";

// One person per line (see groupPartyRows). Roles and lists are joined, and the result is sorted by name. The ID-number hash is not
// in the output.
export function mergeParties(rows: readonly PartyRow[]): Party[] {
  const parties = groupPartyRows(rows).map(({ key, rows: group }): Party => ({
    key,
    name: group[0]!.name,
    roles: [...new Set(group.map((row) => row.role.trim()).filter(Boolean))],
    sources: [...new Set(group.map((row) => row.source))] as PartySource[],
    corporate: group.some((row) => row.corporate),
    ...(group[0]!.detail ? { detail: group[0]!.detail } : {}),
  }));
  return parties.sort((a, b) => a.name.localeCompare(b.name));
}
