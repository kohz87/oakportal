import type { Ctx } from "@/lib/ctx/types";
import { findBatchEnvelope } from "./find-batch-envelope";
import { EnvelopeStop, type EnvelopeStopped } from "./envelope-stop";

export type EnvelopeFailure = { envelopeId: string | null; stop: EnvelopeStopped | null };

// What the page has to know about a company whose envelope was not made, beside the words: the draft envelope it left, if any, and why it stopped, when somebody can do something about it.
export async function envelopeFailure(ctx: Ctx, { batchId, companyId }: { batchId: string; companyId: string }, err: unknown): Promise<EnvelopeFailure> {
  return { envelopeId: await findBatchEnvelope(ctx, batchId, companyId).catch(() => null), stop: err instanceof EnvelopeStop ? err.stop : null };
}
