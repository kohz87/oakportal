import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { assertFinancialModel } from "./assert-financial-model";
import { buildMergedFileName } from "./build-merged-file-name";
import { mergeFilesToPdf } from "./merge-files-to-pdf";
import { runFinancialExtractionSafely } from "./run-financial-extraction-safely";
import type { ExtractFinancialResult } from "./extract-financial-document";
import { uploadFinancialSchema, type UploadFinancialInput } from "./upload-financial-schema";

export interface UploadedFinancialDocument {
  documentId: string;
  name: string;
  duplicateOfId: string | null;
  // Null when the upload was made without AI.
  extraction: ExtractFinancialResult | null;
}

// Files documents into the vault with the upload options: optional merge into one PDF, then each file through the normal
// vault upload checks. With AI on, each new document is read for review; without AI nothing is read and the details are
// entered by hand. An extraction failure never undoes an upload.
export async function uploadFinancialDocuments(ctx: Ctx, input: UploadFinancialInput): Promise<UploadedFinancialDocument[]> {
  const valid = parseOrThrow(uploadFinancialSchema, input);
  await requirePermission(ctx, "vault", "create");
  const useAi = valid.aiMode === "AI";
  const model = useAi ? await assertFinancialModel(ctx, valid.model) : undefined;
  const files =
    valid.mergeIntoOne && valid.files.length > 1
      ? [{ name: buildMergedFileName(valid.files[0]!.name), type: "application/pdf", bytes: await mergeFilesToPdf(valid.files) }]
      : valid.files;
  const results: UploadedFinancialDocument[] = [];
  for (const file of files) {
    const created = await uploadVaultDocument(ctx, {
      file,
      companyId: valid.companyId ?? null,
      contactId: valid.contactId ?? null,
      category: valid.category ?? null,
      source: "STAFF",
    });
    const extraction = useAi
      ? await runFinancialExtractionSafely(ctx, { documentId: created.documentId, model, additionalContext: valid.additionalContext ?? null })
      : null;
    results.push({ documentId: created.documentId, name: file.name, duplicateOfId: created.duplicateOfId, extraction });
  }
  return results;
}
