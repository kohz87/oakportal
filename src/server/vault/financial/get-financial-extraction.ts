import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { FinancialView } from "./financial-types";
import { financialDocumentSchema } from "./financial-input-schemas";
import { loadFinancialView } from "./load-financial-view";
import { loadLiveDocument } from "./load-live-document";

// The financial reading of a document for the review screen, or null when there is none yet.
export async function getFinancialExtraction(ctx: Ctx, input: unknown): Promise<FinancialView | null> {
  const { documentId } = parseOrThrow(financialDocumentSchema, input);
  await requirePermission(ctx, "vault", "read");
  const scoped = getScopedDb(ctx);
  await loadLiveDocument(scoped, documentId);
  return loadFinancialView(scoped, documentId);
}
