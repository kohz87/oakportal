import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeForExistingSchema } from "../schemas";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { bizfileExtractionSchema } from "./bizfile-extraction-schema";
import { recordBizfileExtraction } from "./record-bizfile-extraction";

const NOT_READ = "This BizFile has not been read. Upload it again.";

// Offers a saved reading to the existing company with the same UEN. The reading is parsed again (no AI call), the document is
// filed under that company, and the normal BizFile proposal is written. The company is found by UEN here, never taken from the caller.
export async function proposeBizfileForExistingCompany(ctx: Ctx, input: unknown): Promise<{ proposalId: string; companyId: string }> {
  const { documentId } = parseOrThrow(proposeForExistingSchema, input);
  await requirePermission(ctx, "vault", "update");
  await requirePermission(ctx, "intake", "create");
  const scoped = getScopedDb(ctx);
  const document = await scoped.document.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { id: true, fileName: true, companyId: true, extractionStatus: true, extractedData: true, subCategory: true },
  });
  if (!document) throw new NotFoundError("Document not found.");
  if (document.subCategory !== "BIZFILE") throw new ValidationError(NOT_READ);
  const parsed = document.extractionStatus === "SUCCEEDED" ? bizfileExtractionSchema.safeParse(document.extractedData) : null;
  const extracted = parsed?.success ? parsed.data : null;
  const uen = extracted?.uen;
  if (!extracted || !uen) throw new ValidationError(NOT_READ);
  const company = await scoped.company.findFirst({ where: { uen, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("No company has this UEN any more.");
  if (document.companyId && document.companyId !== company.id) throw new ConflictError("This BizFile is filed under another company.");
  const extraction = await scoped.documentExtraction.findFirst({
    where: { documentId, status: "SUCCEEDED" },
    orderBy: { createdAt: "desc" },
    select: { id: true, model: true },
  });
  if (!extraction) throw new ValidationError(NOT_READ);
  await updateVaultDocument(ctx, { documentId, companyId: company.id });
  // A second press (another tab, Back after the redirect) opens the item that is already waiting instead of making another.
  const waiting = await scoped.proposal.findFirst({
    where: { status: "PENDING", source: "BIZFILE", sourceRef: documentId, companyId: company.id },
    select: { id: true },
  });
  if (waiting) return { proposalId: waiting.id, companyId: company.id };
  const { proposalId } = await recordBizfileExtraction(ctx, {
    documentId,
    documentName: document.fileName,
    companyId: company.id,
    extracted,
    model: extraction.model,
    extractionId: extraction.id,
  });
  return { proposalId, companyId: company.id };
}
