import type { DocumentPickers, PrefillSource } from "./picker-types";

// The document named in the link (?doc= from the vault, ?generated= from generation), if it is in the pickers.
export function findPrefill(
  pickers: DocumentPickers,
  vaultId: string | undefined,
  generatedId: string | undefined,
): PrefillSource | null {
  if (vaultId) {
    const row = pickers.vault.find((document) => document.id === vaultId);
    return row ? { source: "VAULT", documentId: row.id, name: row.name, companyId: row.companyId, companyName: row.companyName } : null;
  }
  if (generatedId) {
    const row = pickers.generated.find((document) => document.id === generatedId);
    // A document that is not finalised cannot start an envelope; the picker shows it greyed with the reason.
    return row && !row.blockedReason ? { source: "GENERATED", documentId: row.id, name: row.name, companyId: row.companyId, companyName: row.companyName } : null;
  }
  return null;
}
