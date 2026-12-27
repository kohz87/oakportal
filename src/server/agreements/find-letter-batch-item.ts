import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The generation batch item that holds the agreement's letter (started with the draft).
export async function findLetterBatchItem(ctx: Ctx, generatedDocumentId: string) {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId },
    select: { id: true, batchId: true, templateId: true, status: true },
  });
  if (!item) throw new NotFoundError("The engagement letter for this agreement could not be found.");
  return item;
}
