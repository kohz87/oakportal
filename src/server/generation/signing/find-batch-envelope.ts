import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { currentBatchEnvelope } from "./current-batch-envelope";

// The envelope of one company of a batch, when there is one this person may open.
export async function findBatchEnvelope(ctx: Ctx, batchId: string, companyId: string, part: readonly string[] = []): Promise<string | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const { envelopeId, known } = await currentBatchEnvelope(ctx, { batchId, companyId, part });
  return known ? envelopeId : null;
}
