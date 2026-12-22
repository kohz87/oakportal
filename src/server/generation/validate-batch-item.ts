import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { CLAIM_TIMEOUT_MS } from "./claim-batch-item";
import { ConflictError, ValidationError } from "@/lib/errors";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import { assertDraftDocument } from "./assert-draft-document";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadTemplateData } from "./load-template-data";
import { loadBatchItemContext } from "./load-batch-item-context";
import { batchItemRefSchema } from "./schemas";
import { readPlaceholderKeys } from "./read-placeholder-keys";
import { loadItemAnswers } from "./sources/load-item-answers";
import { withMasterValues } from "./with-master-values";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

// Checks the placeholders of one item against its company and the batch values. Missing ones become diagnostics.
export async function validateBatchItem(ctx: Ctx, input: unknown) {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { batch, item, template, templateIds, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  const keys = readPlaceholderKeys(template.placeholders);
  const master = (batch.masterFieldValues ?? {}) as Record<string, string>;
  // A chosen person who is gone counts as no answer here: rendering, which comes next, says so on the item.
  const loaded = await loadItemAnswers(ctx, { configuration: item.configuration, companyId: document.companyId, templateIds }).catch((err: unknown) => {
    if (err instanceof ValidationError) return null;
    throw err;
  });
  const own = (loaded?.specs ?? []).filter((spec) => keys.includes(spec.key));
  const data = withMasterValues({ ...master, ...loaded?.answers.values }, await loadTemplateData(ctx, document.companyId, documentYearEnd(own, master)));
  const missing = findMissingPlaceholders(keys, data);
  const status = missing.length > 0 ? "NEEDS_INPUT" : "READY";
  // Never overwrite GENERATING: a render holding a fresh claim owns the item until it finishes.
  const staleBefore = new Date(Date.now() - CLAIM_TIMEOUT_MS);
  const result = await getScopedDb(ctx).documentGenerationBatchItem.updateMany({
    where: {
      id: itemId,
      batchId,
      OR: [{ status: { not: "GENERATING" } }, { generationClaimedAt: { lt: staleBefore } }],
    },
    data: { status, validationDiagnostics: { missing } },
  });
  if (result.count !== 1) throw new ConflictError("This document is already being generated. Wait for it to finish.");
  return { status, missing };
}

