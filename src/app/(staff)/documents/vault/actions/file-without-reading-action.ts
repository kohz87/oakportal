"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { fileVaultDocumentWithoutReading } from "@/server/vault/file-vault-document-without-reading";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

// Files a pending document without a financial reading, so it leaves "Pending review".
export async function fileWithoutReadingAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await fileVaultDocumentWithoutReading(ctx, { documentId });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Filed without reading." };
}
