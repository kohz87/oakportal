import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";

// The id of the envelope that takes one company's documents of a batch. It follows from the two, so there can never be a second one at a time. round: how many made before it are closed (currentBatchEnvelope). part: the documents it takes when some were left out; it
// follows from those too, in any order, so that the others can have an envelope of their own.
export function batchEnvelopeId(ctx: Ctx, batchId: string, companyId: string, part: readonly string[] = [], round = 0): string {
  return "e" + createHash("sha256").update(["envelope", ctx.workspaceId, batchId, companyId, ...[...new Set(part)].sort(), ...(round > 0 ? ["#" + round] : [])].join("|")).digest("hex").slice(0, 24);
}
