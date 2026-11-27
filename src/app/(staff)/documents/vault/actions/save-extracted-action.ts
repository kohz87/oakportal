"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { formValue } from "../_lib/form-value";
import { planExtractedReading } from "../_lib/plan-extracted-reading";
import { revalidateVault } from "../_lib/revalidate-vault";
import { saveExtractedReading } from "../_lib/save-extracted-reading";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";
import { vaultUpdateInput } from "../_lib/vault-update-input";

// Saves the Extracted tab. The reading part is checked first (changed? approved? stale? a BizFile?) without writing, then
// the document type and company are saved, then the reading, so a refusal of either part is found before anything is
// written. It sends only the fields the tab shows; the name, sub-category and contacts are never touched from here.
export async function saveExtractedAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  let documentSaved = false;
  try {
    const ctx = await requireCtx();
    const plan = await planExtractedReading(ctx, documentId, formData);
    await updateVaultDocument(ctx, vaultUpdateInput(formData, documentId));
    documentSaved = true;
    if (plan) await saveExtractedReading(ctx, plan);
  } catch (err) {
    const state = toVaultActionState(err);
    if (documentSaved && err instanceof AppError) {
      return { ...state, error: "The document type and company were saved, but the reading was not. " + state.error };
    }
    return state;
  }
  revalidateVault(documentId);
  return { ok: true, message: "Corrections saved." };
}
