import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { signingBatchId } from "../signing/signing-batch-id";

// The first document made from a saved draft that is not there any more, so that its address still leads to the documents; null when none is known.
export async function findMadeFromDraft(ctx: Ctx, draftId: string): Promise<string | null> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { batchId: signingBatchId(ctx, "draft-" + draftId), batch: { createdById: ctx.userId ?? "", deletedAt: null }, generatedDocument: { deletedAt: null } },
    orderBy: { createdAt: "asc" },
    select: { generatedDocumentId: true },
  });
  return item?.generatedDocumentId ?? null;
}
