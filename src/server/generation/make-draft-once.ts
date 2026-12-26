import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBatchItem } from "./generate-batch-item";
import { loadOpenPoints } from "./load-open-points";
import type { RenderItemResult } from "./render-batch-item";
import { generateBatchItemSchema } from "./schemas";

// Makes one draft of a batch for its page. Pressed again because the answer was lost, it says what was made then and makes nothing a second time: somebody may have
// written in the draft since, and its seal tells that when its envelope is made (makeBatchEnvelope).
export async function makeDraftOnce(ctx: Ctx, input: unknown): Promise<RenderItemResult> {
  const { batchId, itemId } = parseOrThrow(generateBatchItemSchema, input);
  await requirePermission(ctx, "generation", "update");
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId }, select: { status: true, generatedDocumentId: true, validationDiagnostics: true } });
  if (item?.status !== "GENERATED") return generateBatchItem(ctx, input);
  const told = isRecord(item.validationDiagnostics) ? item.validationDiagnostics : {};
  const keys = (value: unknown) => (Array.isArray(value) ? value.filter((key): key is string => typeof key === "string") : []);
  const open = (await loadOpenPoints(ctx, [item.generatedDocumentId])).get(item.generatedDocumentId);
  return { status: "GENERATED", missing: keys(told.missing), blank: keys(told.blank), needs: open?.needs ?? [], message: open?.stops?.join(" ") ?? "" };
}
