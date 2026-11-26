"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState } from "../_lib/to-vault-action-state";
import type { VaultUploadActionState } from "../_lib/vault-action-state";

// Uploads one file from the upload screen. The screen sends the files one at a time, so each has its own result.
export async function uploadVaultFileAction(formData: FormData): Promise<VaultUploadActionState> {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Choose a file to upload.", fieldErrors: {} };
  }
  try {
    const ctx = await requireCtx();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await uploadVaultDocument(ctx, {
      file: { name: file.name, type: file.type, bytes },
      companyId: formValue(formData, "companyId"),
      category: formValue(formData, "category"),
      source: "STAFF",
    });
    revalidateVault(null);
    return { ok: true, documentId: result.documentId, duplicateOfId: result.duplicateOfId };
  } catch (err) {
    return toVaultActionState(err);
  }
}
