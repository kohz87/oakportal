import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { batchEnvelopeId } from "./batch-envelope-id";

// The envelope of one company of a batch, when there is one this person may open.
export async function findBatchEnvelope(ctx: Ctx, batchId: string, companyId: string): Promise<string | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const row = await getScopedDb(ctx).esigningEnvelope.findFirst({ where: { id: batchEnvelopeId(ctx, batchId, companyId), deletedAt: null }, select: { id: true } });
  return row?.id ?? null;
}
