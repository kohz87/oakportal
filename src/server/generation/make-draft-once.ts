import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBatchItem } from "./generate-batch-item";
import type { RenderItemResult } from "./render-batch-item";
import { generateBatchItemSchema } from "./schemas";
import { shownFingerprint } from "./shown-fingerprint";

// revision: the document as it was made from what this page shows. Null when it was made from something else, so nobody here has seen it as it is.
export type MadeDraft = RenderItemResult & { revision: number | null };

// Makes one draft of a batch for its page. Pressed again because the answer was lost, it says what was made then and makes nothing a second time: somebody may have
// written in the draft since.
export async function makeDraftOnce(ctx: Ctx, input: unknown): Promise<MadeDraft> {
  const { batchId, itemId, shown } = parseOrThrow(generateBatchItemSchema, input);
  await requirePermission(ctx, "generation", "update");
  const db = getScopedDb(ctx);
  const print = shownFingerprint(shown);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId }, select: { status: true, generatedDocumentId: true, previewFingerprint: true, validationDiagnostics: true } });
  const madeAs = async () => {
    const version = await db.generatedDocumentVersion.findFirst({ where: { documentId: item!.generatedDocumentId, reason: { in: ["made", "remade"] } }, orderBy: { number: "desc" }, select: { revision: true } });
    return version?.revision ?? null;
  };
  if (item?.status === "GENERATED") {
    const told = isRecord(item.validationDiagnostics) ? item.validationDiagnostics : {};
    const keys = (value: unknown) => (Array.isArray(value) ? value.filter((key): key is string => typeof key === "string") : []);
    return { status: "GENERATED", missing: keys(told.missing), blank: keys(told.blank), message: "", revision: item.previewFingerprint === print ? await madeAs() : null };
  }
  const made = await generateBatchItem(ctx, input);
  if (made.status !== "GENERATED") return { ...made, revision: null };
  await db.documentGenerationBatchItem.updateMany({ where: { id: itemId, batchId }, data: { previewFingerprint: print } });
  return { ...made, revision: await madeAs() };
}
