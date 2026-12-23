import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// A batch is sent for signing only by the person who started it.
export async function assertOwnBatch(ctx: Ctx, batchId: string): Promise<void> {
  const batch = await getScopedDb(ctx).documentGenerationBatch.findFirst({ where: { id: batchId, createdById: ctx.userId ?? "" }, select: { id: true } });
  if (!batch) throw new NotFoundError("These drafts were not found.");
}
