import type { PrefillRows } from "./picker-types";

// When the link names a generated document that cannot be signed yet, the reason to show in the wizard; otherwise null.
export function prefillBlockedReason(rows: PrefillRows, generatedId: string | undefined, vaultId: string | undefined): string | null {
  if (vaultId || !generatedId) return null;
  return rows.generated.find((document) => document.id === generatedId)?.blockedReason ?? null;
}
