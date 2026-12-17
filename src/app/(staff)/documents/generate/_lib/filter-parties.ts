import type { Party } from "@/lib/templates/party/party-types";

// The people whose name holds the search text, and what to say when the list is empty.
export function filterParties(parties: readonly Party[], query: string): { matches: Party[]; message: string | null } {
  const needle = query.trim().toLowerCase();
  const matches = needle ? parties.filter((party) => party.name.toLowerCase().includes(needle)) : [...parties];
  const message = parties.length === 0 ? "No one is recorded here." : matches.length === 0 ? "No one matches that search." : null;
  return { matches, message };
}
