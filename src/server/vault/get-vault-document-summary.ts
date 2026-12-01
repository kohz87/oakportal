import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadCompanyNames } from "./load-company-names";
import { loadFinancialSummaries } from "./load-financial-summaries";
import { loadProcessingRows } from "./load-processing-rows";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { NO_RECORD_PIPELINE_STATUS } from "./vault-status-groups";

// The safe metadata of one vault document, in the same shape as a list_documents row: no file, no page text and no extracted
// lines. The file name is masked here; the vendor name and document number (from the financial summary) are not, and rely on
// sanitizeOutput, which masks ID-number text in every string an agent receives. Deleted documents are not found. Needs vault read, so an agent can only read what its token creator can.
export async function getVaultDocumentSummary(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "vault", "read");
  const db = getScopedDb(ctx);
  const { document } = await loadVaultDocumentRow(db, documentId);
  const [processing, companies, financial] = await Promise.all([
    loadProcessingRows(ctx, [document.id]),
    loadCompanyNames(ctx, document.companyId ? [document.companyId] : []),
    loadFinancialSummaries(ctx, [document.id]),
  ]);
  const pd = processing.get(document.id);
  const fin = financial.get(document.id);
  return {
    id: document.id,
    fileName: maskIdText(document.fileName),
    documentType: document.documentType,
    category: document.category,
    subCategory: document.subCategory,
    companyId: document.companyId,
    companyName: document.companyId ? (companies.get(document.companyId) ?? null) : null,
    uploadedByName: document.uploadedByName,
    createdAt: document.createdAt,
    pipelineStatus: pd?.pipelineStatus ?? NO_RECORD_PIPELINE_STATUS,
    duplicateStatus: pd?.duplicateStatus ?? "NONE",
    pageCount: pd?.pageCount ?? null,
    financialStatus: fin?.status ?? null,
    vendorName: fin?.vendorName ?? null,
    documentNumber: fin?.documentNumber ?? null,
    documentDate: fin?.documentDate ?? null,
    currency: fin?.currency ?? null,
    totalCents: fin?.totalCents ?? null,
  };
}
