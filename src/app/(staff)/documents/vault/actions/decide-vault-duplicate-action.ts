"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { decideVaultDuplicate } from "@/server/vault/decide-vault-duplicate";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

export async function decideVaultDuplicateAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await decideVaultDuplicate(ctx, { documentId, decision: formValue(formData, "decision") ?? "" });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Decision saved." };
}
