import { complete } from "@/lib/ai/complete";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { loadDocumentText } from "@/server/intake/extraction/load-document-text";
import { AI_PROVIDER_LABEL } from "@/server/intake/extraction/extraction-constants";
import { buildFinancialMessages } from "./build-financial-messages";
import { buildFinancialValues } from "./build-financial-values";
import { assertFinancialModel } from "./assert-financial-model";
import { BAD_REPLY_MESSAGE, FINANCIAL_PURPOSE, NO_TEXT_MESSAGE, REQUEST_FAILED_MESSAGE } from "./financial-constants";
import { extractFinancialSchema } from "./financial-input-schemas";
import { loadFinancialExtraction } from "./load-financial-extraction";
import { loadLiveDocument } from "./load-live-document";
import { maskFinancialInput } from "./mask-financial-input";
import { parseFinancialReply } from "./parse-financial-reply";
import { recordFinancialReading } from "./record-financial-reading";
import { isAiNeedsDefault } from "@/lib/ai/is-ai-needs-default";
import { isAiNotSetUp } from "@/lib/ai/is-ai-not-set-up";

export type ExtractFinancialResult =
  | { status: "SUCCEEDED"; documentId: string }
  | { status: "FAILED"; documentId: string; message: string }
  | { status: "NOT_CONFIGURED"; needsDefault?: true };

// Reads an invoice, receipt or bill from the page text of a vault document with the AI connector, then saves the reading
// for review. ID numbers are masked before anything is sent. A document with no page text (a scan) is not sent.
export async function extractFinancialDocument(ctx: Ctx, input: unknown): Promise<ExtractFinancialResult> {
  const valid = parseOrThrow(extractFinancialSchema, input);
  assertPersonWrite(ctx);
  await requirePermission(ctx, "vault", "update");
  const scoped = getScopedDb(ctx);
  await loadLiveDocument(scoped, valid.documentId);
  const existing = await loadFinancialExtraction(scoped, valid.documentId);
  if (existing?.reviewStatus === "APPROVED") {
    throw new ConflictError("This reading is approved and cannot be replaced.");
  }
  const model = await assertFinancialModel(ctx, valid.model);
  const documentId = valid.documentId;
  const rawText = await loadDocumentText(ctx, documentId);
  if (!rawText) return { status: "FAILED", documentId, message: NO_TEXT_MESSAGE };
  const masked = maskFinancialInput(rawText, valid.additionalContext ?? null);
  let reply;
  try {
    reply = await complete(ctx, {
      purpose: FINANCIAL_PURPOSE,
      messages: buildFinancialMessages(masked.text, masked.note),
      maxTokens: 3000,
      model,
    });
  } catch (err) {
    if (isAiNotSetUp(err)) return isAiNeedsDefault(err) ? { status: "NOT_CONFIGURED", needsDefault: true } : { status: "NOT_CONFIGURED" };
    const message = err instanceof AppError ? err.message : REQUEST_FAILED_MESSAGE;
    return { status: "FAILED", documentId, message };
  }
  const parsed = parseFinancialReply(reply.text);
  if (!parsed.ok) return { status: "FAILED", documentId, message: BAD_REPLY_MESSAGE };
  await recordFinancialReading(ctx, {
    documentId,
    values: buildFinancialValues(parsed.value),
    provider: AI_PROVIDER_LABEL,
    model: reply.model,
  });
  return { status: "SUCCEEDED", documentId };
}
