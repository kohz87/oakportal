"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { formValue } from "../_lib/form-value";
import { formValues } from "../_lib/form-values";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

// Saves the details form of a vault document. Blank company and category mean "none".
export async function updateVaultDocumentAction(
  _previous: VaultActionState,
  formData: FormData,
): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await updateVaultDocument(ctx, {
      documentId,
      name: formData.get("name") ?? "",
      category: formValue(formData, "category"),
      subCategory: formValue(formData, "subCategory"),
      companyId: formValue(formData, "companyId"),
      contactIds: formValues(formData, "contactIds"),
    });
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Details saved." };
}
