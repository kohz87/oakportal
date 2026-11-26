"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteVaultDocument } from "@/server/vault/delete-vault-document";
import { restoreVaultDocument } from "@/server/vault/restore-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

// Moves a document to the bin (form field mode "delete") or back out of it (mode "restore").
// Deleting leaves the detail page, so the person lands on the list.
export async function setVaultDeletedAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  const mode = formValue(formData, "mode");
  try {
    const ctx = await requireCtx();
    if (mode === "restore") {
      await restoreVaultDocument(ctx, { documentId });
    } else {
      await deleteVaultDocument(ctx, { documentId, reason: formValue(formData, "reason") });
    }
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  if (mode !== "restore") redirect("/documents/vault");
  return { ok: true, message: "Document restored." };
}
