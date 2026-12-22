import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { CLAIM_TIMEOUT_MS } from "./claim-batch-item";
import { ConflictError } from "@/lib/errors";
import { assertDraftDocument } from "./assert-draft-document";
import { assertNotLiveText } from "./live/assert-not-live-text";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadTemplateData } from "./load-template-data";
import { loadBatchItemContext } from "./load-batch-item-context";
import { batchItemRefSchema } from "./schemas";
import { loadItemParts } from "./sections/load-item-parts";
import { withMasterValues } from "./with-master-values";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

// Checks the fields one item prints (those of its sections that are on) against its company and the batch values. Missing ones become diagnostics.
export async function validateBatchItem(ctx: Ctx, input: unknown) {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { master, item, template, templates, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  assertNotLiveText(document);
  // A chosen person who is gone counts as no answer here: rendering, which comes next, says so on the item.
  const { typed, printed, yearEnd } = await loadItemParts(ctx, { configuration: item.configuration, since: item.createdAt, companyId: document.companyId, master, template, templates, skipGone: true });
  const missing = findMissingPlaceholders(printed, withMasterValues(typed, await loadTemplateData(ctx, document.companyId, yearEnd)));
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

