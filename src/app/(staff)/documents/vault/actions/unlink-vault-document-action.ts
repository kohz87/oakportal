"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkVaultDocument } from "@/server/vault/unlink-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

export async function unlinkVaultDocumentAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await unlinkVaultDocument(ctx, { documentId, linkId: formValue(formData, "linkId") ?? "" });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Link removed." };
}
