import { decryptSourceSecret } from "../../migrate/transform/decrypt-source-secret";

export const PLAIN_PREFIX = "oakcloud-plain:";

// Unlocks one fixture secret with the made-up fixture key and stores it as "oakcloud-plain:" plus the value, as Oakcloud's
// backup does. A value that cannot be opened keeps its original text, unmarked, and is counted as locked.
export function unlockFixtureSecret(value: unknown, keyText: string): { value: unknown; locked: boolean } {
  if (typeof value !== "string" || value.length === 0) return { value, locked: false };
  try {
    return { value: PLAIN_PREFIX + decryptSourceSecret(value, keyText), locked: false };
  } catch {
    return { value, locked: true };
  }
}
