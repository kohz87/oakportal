"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { moveVaultDocumentBackToReview } from "@/server/vault/move-vault-document-back-to-review";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

// Undoes "File without reading": the document goes back to Pending review.
export async function moveBackToReviewAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await moveVaultDocumentBackToReview(ctx, { documentId });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Moved back to review." };
}
