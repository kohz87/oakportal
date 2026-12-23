import type { Ctx } from "@/lib/ctx/types";
import { findBatchEnvelope } from "./find-batch-envelope";
import { SendStop, type SendStopped } from "./send-stop";

export type SendFailure = { envelopeId: string | null; stop: SendStopped | null };

// What the page has to know about a company that did not go out, beside the words: the draft envelope it left, if any, and why it stopped, when somebody can do something about it.
export async function sendFailure(ctx: Ctx, { batchId, companyId }: { batchId: string; companyId: string }, err: unknown): Promise<SendFailure> {
  return { envelopeId: await findBatchEnvelope(ctx, batchId, companyId).catch(() => null), stop: err instanceof SendStop ? err.stop : null };
}
