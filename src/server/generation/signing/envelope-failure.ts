import type { Ctx } from "@/lib/ctx/types";
import { findBatchEnvelope } from "./find-batch-envelope";
import { EnvelopeStop, type EnvelopeStopped } from "./envelope-stop";

export type EnvelopeFailure = { envelopeId: string | null; stop: EnvelopeStopped | null };

// What the page has to know about a company whose envelope was not made, beside the words: the draft envelope it left, if any, and why it stopped, when somebody can do something about it.
export async function envelopeFailure(ctx: Ctx, { batchId, companyId, documentIds, leftOut = [] }: { batchId: string; companyId: string; documentIds: string[]; leftOut?: string[] }, err: unknown): Promise<EnvelopeFailure> {
  const taken = err instanceof EnvelopeStop ? err.envelopeId : null;
  return { envelopeId: taken ?? (await findBatchEnvelope(ctx, batchId, companyId, leftOut.length > 0 ? documentIds : []).catch(() => null)), stop: err instanceof EnvelopeStop ? err.stop : null };
}
