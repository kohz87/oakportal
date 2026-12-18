import type { PrefillRows, PrefillSource } from "./picker-types";

// The document named in the link (?doc= from the vault, ?generated= from generation), if it was found.
export function findPrefill(
  rows: PrefillRows,
  vaultId: string | undefined,
  generatedId: string | undefined,
): PrefillSource | null {
  if (vaultId) {
    const row = rows.vault.find((document) => document.id === vaultId);
    return row ? { source: "VAULT", documentId: row.id, name: row.name, companyId: row.companyId, companyName: row.companyName } : null;
  }
  if (generatedId) {
    const row = rows.generated.find((document) => document.id === generatedId);
    // A document that is not finalised cannot start an envelope; the picker shows it greyed with the reason.
    return row && !row.blockedReason ? { source: "GENERATED", documentId: row.id, name: row.name, companyId: row.companyId, companyName: row.companyName } : null;
  }
  return null;
}
