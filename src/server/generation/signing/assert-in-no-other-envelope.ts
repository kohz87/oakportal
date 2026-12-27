import type { Ctx } from "@/lib/ctx/types";
import { joinNames } from "@/lib/labels/join-names";
import { EnvelopeStop } from "./envelope-stop";
import { openEnvelopesOf } from "./open-envelopes-of";

// Refuses documents that are in an envelope already, made here or in e-signing: signers would get them twice. envelopeId: the one that is being made.
export async function assertInNoOtherEnvelope(ctx: Ctx, documents: readonly { id: string; title: string }[], envelopeId: string): Promise<void> {
  const open = await openEnvelopesOf(ctx, documents.map(({ id }) => id));
  const taken = documents.filter(({ id }) => open.has(id) && open.get(id)!.envelopeId !== envelopeId);
  if (taken.length === 0) return;
  const isOne = taken.length === 1;
  const isHalf = taken.every(({ id }) => open.get(id)!.half);
  throw new EnvelopeStop("taken", joinNames(taken.map(({ title }) => title)) + (isOne ? " is" : " are") + (isHalf ? " in an envelope that isn’t finished" : " in another envelope already") + ", so no envelope was made. Leave " + (isOne ? "it" : "them") + " out, or " + (isHalf ? "open that envelope and discard it first." : "take " + (isOne ? "it" : "them") + " out of that envelope first."), taken.map(({ id }) => id), open.get(taken[0]!.id)!.envelopeId);
}
