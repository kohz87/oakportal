import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftDocument } from "./assert-draft-document";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadTemplateData } from "./load-template-data";
import { loadBatchItemContext } from "./load-batch-item-context";
import { batchItemRefSchema } from "./schemas";
import { readPlaceholderKeys } from "./read-placeholder-keys";
import { withMasterValues } from "./with-master-values";

// Checks the placeholders of one item against its company and the batch values. Missing ones become diagnostics.
export async function validateBatchItem(ctx: Ctx, input: unknown) {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  const { batch, template, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  const data = withMasterValues(batch.masterFieldValues, await loadTemplateData(ctx, document.companyId));
  const missing = findMissingPlaceholders(readPlaceholderKeys(template.placeholders), data);
  const status = missing.length > 0 ? "NEEDS_INPUT" : "READY";
  await getScopedDb(ctx).documentGenerationBatchItem.updateMany({
    where: { id: itemId, batchId },
    data: { status, validationDiagnostics: { missing } },
  });
  return { status, missing };
}

