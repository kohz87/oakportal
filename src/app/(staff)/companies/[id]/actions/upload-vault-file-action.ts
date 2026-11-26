"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { readUploadFile } from "@/lib/uploads/read-upload-file";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Adds one file to the company's vault. The drop zone sends each file as its own call, to stay under the body limit.
export async function uploadVaultFileAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  try {
    const ctx = await requireCtx();
    const file = await readUploadFile(formData.get("file"));
    await uploadVaultDocument(ctx, { file, companyId, source: "STAFF" });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
