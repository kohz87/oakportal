"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { requirePermission } from "@/lib/permissions/require-permission";
import { AppError, ValidationError } from "@/lib/errors";
import { bizfileModelChoiceSchema } from "@/server/intake/extraction/bizfile-model-choice";
import { resolveBizfileModel } from "@/server/intake/extraction/resolve-bizfile-model";
import { extractDocument } from "@/server/intake/extraction/extract-document";
import type { ExtractDocumentResult } from "@/server/intake/extraction/extract-document-result";
import { effectiveBizfileModel } from "../_lib/effective-bizfile-model";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import type { BizfileUploadState } from "../_lib/bizfile-upload-state";
import { NEW_COMPANY_CHOICE } from "../_lib/new-company-choice";
import { textFormField } from "../_lib/text-form-field";

const BIZFILE_CATEGORY = "CORPORATE_SECRETARIAL";

// Stores the BizFile in the vault as a BizFile sub-category of the company, reads it, and opens the intake item.
// With no AI connector the file stays in the vault and the form says so.
export async function uploadBizfileAction(_previous: BizfileUploadState, formData: FormData): Promise<BizfileUploadState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Choose a BizFile to upload.", fieldErrors: {} };
  }
  const companyId = textFormField(formData, "companyId");
  if (!companyId) {
    return { status: "error", error: "Choose the company first.", fieldErrors: { companyId: ["Choose the company this BizFile is for."] } };
  }
  const isNewCompany = companyId === NEW_COMPANY_CHOICE;
  const choice = bizfileModelChoiceSchema.safeParse(textFormField(formData, "aiModel") || "auto");
  if (!choice.success) {
    return { status: "error", error: "Choose one of the listed AI models.", fieldErrors: { aiModel: ["Choose one of the listed AI models."] } };
  }
  const additionalContext = textFormField(formData, "additionalContext") || null;
  let documentId = "";
  let result: ExtractDocumentResult;
  try {
    const ctx = await requireCtx();
    // Permission first, then the chosen model is checked against the AI connector before the file is stored.
    if (isNewCompany) await requirePermission(ctx, "companies", "create");
    await requirePermission(ctx, "vault", "create");
    const model = await effectiveBizfileModel(ctx, choice.data);
    await resolveBizfileModel(ctx, model);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadVaultDocument(ctx, {
      file: { name: file.name, type: file.type, bytes },
      ...(isNewCompany ? {} : { companyId }),
      category: BIZFILE_CATEGORY,
      source: "STAFF",
    });
    documentId = uploaded.documentId;
    await updateVaultDocument(ctx, {
      documentId,
      name: file.name,
      category: BIZFILE_CATEGORY,
      subCategory: "BIZFILE",
      ...(isNewCompany ? {} : { companyId }),
    });
    result = await extractDocument(ctx, { documentId, additionalContext, aiModel: model, newCompany: isNewCompany });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof AppError) {
      return { status: "error", error: err.message, fieldErrors: err instanceof ValidationError ? err.fieldErrors : {} };
    }
    return { status: "error", error: "Something went wrong. Try again.", fieldErrors: {} };
  }
  revalidatePath("/documents/intake");
  if (result.status === "SUCCEEDED") redirect("/documents/intake?item=" + result.proposalId);
  if (result.status === "NOT_CONFIGURED") return result.needsDefault ? { status: "notConfigured", documentId, needsDefault: true } : { status: "notConfigured", documentId };
  if (result.status === "EXISTS") return { status: "exists", documentId, companyId: result.companyId, companyName: result.companyName };
  if (result.status === "WAITING") return { status: "waiting", documentId, proposalId: result.proposalId };
  return { status: "failed", documentId, error: result.message };
}
