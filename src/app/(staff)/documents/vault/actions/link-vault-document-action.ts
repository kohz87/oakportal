"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { linkVaultDocument } from "@/server/vault/link-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

export async function linkVaultDocumentAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await linkVaultDocument(ctx, {
      documentId,
      targetDocumentId: formValue(formData, "targetDocumentId") ?? "",
      linkType: formValue(formData, "linkType") ?? "RELATED",
      notes: formValue(formData, "notes"),
    });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Documents linked." };
}
