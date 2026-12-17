import type { PartyPicks } from "@/lib/templates/party/party-types";

// Picks a person, or drops one already picked. A single picker replaces its pick. current is the list shown (it may be the default), so the first
// change starts from what the user sees. Other companies and tags are left as they are.
export function togglePick(
  picks: PartyPicks,
  at: { companyId: string; tag: string },
  key: string,
  current: readonly string[],
  single: boolean,
): PartyPicks {
  const next = current.includes(key) ? current.filter((item) => item !== key) : single ? [key] : [...current, key];
  return { ...picks, [at.companyId]: { ...(picks[at.companyId] ?? {}), [at.tag]: next } };
}
