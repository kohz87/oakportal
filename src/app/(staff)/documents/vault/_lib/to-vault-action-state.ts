import { errorToForm } from "@/lib/error-to-form";
import type { VaultActionState } from "./vault-action-state";

// Maps a thrown error to the form state. Only app errors (whose messages are written for people) are shown.
export function toVaultActionState(err: unknown): { ok: false; error: string; fieldErrors: Record<string, string[]> } {
  const mapped = errorToForm(err, "Vault action failed");
  return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
}

export type { VaultActionState };
