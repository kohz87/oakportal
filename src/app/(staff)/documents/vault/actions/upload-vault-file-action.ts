"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { readFinancialUploadForm } from "@/server/vault/financial/read-financial-upload-form";
import { summarizeExtraction } from "@/server/vault/financial/summarize-extraction";
import { uploadFinancialDocuments } from "@/server/vault/financial/upload-financial-documents";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState } from "../_lib/to-vault-action-state";
import type { VaultUploadActionState } from "../_lib/vault-action-state";

// Uploads from the upload screen with its options (read with AI or not, model, extra context, merge). The screen sends
// the files one at a time, or all together when they are merged into one document; each call has its own result.
export async function uploadVaultFileAction(formData: FormData): Promise<VaultUploadActionState> {
  try {
    const ctx = await requireCtx();
    const results = await uploadFinancialDocuments(ctx, await readFinancialUploadForm(formData));
    revalidateVault(null);
    const first = results[0];
    if (!first) return { ok: false, error: "Choose a file to upload.", fieldErrors: {} };
    return { ok: true, documentId: first.documentId, duplicateOfId: first.duplicateOfId, note: summarizeExtraction(first.extraction) };
  } catch (err) {
    return toVaultActionState(err);
  }
}
