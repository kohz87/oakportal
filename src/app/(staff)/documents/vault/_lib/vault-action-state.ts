// What a vault form gets back from its server action. Errors are short sentences for the form, never stack traces.
export type VaultActionState =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors: Record<string, string[]> };

export type VaultUploadActionState =
  | { ok: true; documentId: string; duplicateOfId: string | null; note?: string | null }
  | { ok: false; error: string; fieldErrors: Record<string, string[]> };

export const IDLE_VAULT_STATE: VaultActionState = { ok: true };
