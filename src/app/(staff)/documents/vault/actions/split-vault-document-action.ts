"use server";

import { countNoun } from "@/lib/labels/count-noun";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parsePageRanges } from "@/server/vault/split/parse-page-ranges";
import { splitVaultDocument } from "@/server/vault/split/split-vault-document";
import { formValue } from "../_lib/form-value";
import { revalidateVault } from "../_lib/revalidate-vault";
import { toVaultActionState, type VaultActionState } from "../_lib/to-vault-action-state";

export async function splitVaultDocumentAction(_previous: VaultActionState, formData: FormData): Promise<VaultActionState> {
  const documentId = formValue(formData, "documentId") ?? "";
  const ranges = parsePageRanges(formValue(formData, "ranges") ?? "");
  if (!ranges) return { ok: false, error: "Choose where to split the document.", fieldErrors: {} };
  let count = 0;
  try {
    const ctx = await requireCtx();
    count = (await splitVaultDocument(ctx, { documentId, ranges })).partIds.length;
  } catch (err) {
    return toVaultActionState(err);
  }
  revalidateVault(documentId);
  return { ok: true, message: "Split into " + countNoun(count, "document") + ". Open them from the Linked tab." };
}
