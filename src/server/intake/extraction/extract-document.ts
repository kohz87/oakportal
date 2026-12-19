import { complete } from "@/lib/ai/complete";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { extractDocumentSchema } from "../schemas";
import { buildBizfileMessages } from "./bizfile-prompt";
import { EXTRACTION_TEXT_LIMIT } from "./extraction-constants";
import type { ExtractDocumentResult } from "./extract-document-result";
import { loadDocumentText } from "./load-document-text";
import { maskIdNumbers } from "./mask-id-numbers";
import { parseBizfileReply } from "./parse-bizfile-reply";
import { recordBizfileExtraction } from "./record-bizfile-extraction";
import { recordNewCompanyBizfile } from "./record-new-company-bizfile";
import { recordFailedExtraction } from "./record-failed-extraction";
import { resolveBizfileModel } from "./resolve-bizfile-model";
import { isAiNeedsDefault } from "@/lib/ai/is-ai-needs-default";
import { isAiNotSetUp } from "@/lib/ai/is-ai-not-set-up";

const NO_TEXT = "No text could be read from this file. Scanned images are not read yet.";
const BAD_REPLY = "The AI reply could not be read as BizFile details. Try again.";
const REQUEST_FAILED = "The AI request failed. Try again in a few minutes.";

// Reads a vault BizFile: page text, then the AI connector, then a company Proposal for review.
// No connector means NOT_CONFIGURED and no row is written. The model is never asked about an empty document.
export async function extractDocument(ctx: Ctx, input: unknown): Promise<ExtractDocumentResult> {
  const { documentId, additionalContext, aiModel, newCompany } = parseOrThrow(extractDocumentSchema, input);
  await requirePermission(ctx, "vault", "update");
  await requirePermission(ctx, "intake", "create");
  const document = await getScopedDb(ctx).document.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { id: true, fileName: true, companyId: true },
  });
  if (!document) throw new NotFoundError("Document not found.");
  if (newCompany) {
    if (document.companyId) throw new ValidationError("This BizFile is already filed under a company.");
    await requirePermission(ctx, "companies", "create");
  } else if (!document.companyId) {
    throw new ValidationError("Link the BizFile to a company first.", { companyId: ["Choose the company this BizFile is for."] });
  }
  // A model the connector does not have stops the read before anything is asked of the AI.
  const model = await resolveBizfileModel(ctx, aiModel);
  const rawText = await loadDocumentText(ctx, documentId);
  if (!rawText) {
    await recordFailedExtraction(ctx, documentId, NO_TEXT, "");
    return { status: "FAILED", documentId, message: NO_TEXT };
  }
  // ID numbers are masked on the full text, then it is cut, so no number reaches the model.
  const text = maskIdNumbers(rawText).slice(0, EXTRACTION_TEXT_LIMIT);
  const note = additionalContext ? maskIdNumbers(additionalContext) : null;
  let reply;
  try {
    reply = await complete(ctx, {
      purpose: "bizfile-extraction",
      messages: buildBizfileMessages(text, note),
      model,
      maxTokens: 2000,
    });
  } catch (err) {
    if (isAiNotSetUp(err)) return isAiNeedsDefault(err) ? { status: "NOT_CONFIGURED", needsDefault: true } : { status: "NOT_CONFIGURED" };
    const message = err instanceof AppError ? err.message : REQUEST_FAILED;
    await recordFailedExtraction(ctx, documentId, message, "");
    return { status: "FAILED", documentId, message };
  }
  const parsed = parseBizfileReply(reply.text);
  if (!parsed.ok) {
    await recordFailedExtraction(ctx, documentId, BAD_REPLY, reply.model);
    return { status: "FAILED", documentId, message: BAD_REPLY };
  }
  if (newCompany) {
    const read = await recordNewCompanyBizfile(ctx, { documentId, documentName: document.fileName, extracted: parsed.value, model: reply.model });
    if (read.status === "FAILED") return { status: "FAILED", documentId, message: read.message };
    if (read.status === "EXISTS") return { status: "EXISTS", documentId, companyId: read.companyId, companyName: read.companyName };
    return { status: read.status, documentId, proposalId: read.proposalId };
  }
  if (!document.companyId) throw new ValidationError("Link the BizFile to a company first.");
  const { proposalId } = await recordBizfileExtraction(ctx, {
    documentId,
    documentName: document.fileName,
    companyId: document.companyId,
    extracted: parsed.value,
    model: reply.model,
  });
  return { status: "SUCCEEDED", documentId, proposalId };
}
