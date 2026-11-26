import type { PartyKind } from "./party-fields";

// How many rows a section starts with: one past the highest row number found in the echoed values (0 on a fresh form).
export function partyRowCount(values: Record<string, string> | undefined, kind: PartyKind): number {
  let count = 0;
  const prefix = kind + ".";
  for (const key of Object.keys(values ?? {})) {
    if (!key.startsWith(prefix)) continue;
    const index = Number.parseInt(key.slice(prefix.length), 10);
    if (Number.isInteger(index)) count = Math.max(count, index + 1);
  }
  return count;
}
