import { createHash } from "node:crypto";

export { sha256Hex } from "../../../../src/server/vault/sha256-hex";

// Deterministic id for a row or file copied from Oakcloud: the same source key in the same workspace always gives the
// same id, so a re-run updates the row (or finds the file) it wrote before instead of writing it again.
export function migratedId(workspaceId: string, sourceKey: string): string {
  const digest = createHash("sha256").update(workspaceId + "\0" + sourceKey, "utf8").digest("hex");
  return "mig" + digest.slice(0, 24);
}
