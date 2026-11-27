"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { vaultUpdateInput } from "../_lib/vault-update-input";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

// Saves the details form of a vault document: only the fields that form shows (name, sub-category, linked contacts).
export async function updateVaultDocumentAction(
  _previous: VaultActionState,
  formData: FormData,
): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await updateVaultDocument(ctx, vaultUpdateInput(formData, documentId));
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Details saved." };
}
