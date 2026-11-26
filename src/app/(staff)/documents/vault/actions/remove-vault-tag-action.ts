"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeVaultTag } from "@/server/vault/remove-vault-tag";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

export async function removeVaultTagAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await removeVaultTag(ctx, { documentId, tagId: formValue(formData, "tagId") ?? "" });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Tag removed." };
}
