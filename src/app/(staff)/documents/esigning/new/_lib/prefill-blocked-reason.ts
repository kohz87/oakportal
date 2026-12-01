import type { DocumentPickers } from "./picker-types";

// When the link names a generated document that cannot be signed yet, the reason to show in the wizard; otherwise null.
export function prefillBlockedReason(pickers: DocumentPickers, generatedId: string | undefined, vaultId: string | undefined): string | null {
  if (vaultId || !generatedId) return null;
  return pickers.generated.find((document) => document.id === generatedId)?.blockedReason ?? null;
}
