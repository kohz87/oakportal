import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The signing of a letter: a completed envelope holding it, with the day it was completed (null when not recorded),
// or null when none was completed. An envelope the letter joined before its last unlock does not count: the client signed an
// older text. Reads only; the caller has checked permission.
export async function findCompletedSigning(ctx: Ctx, generatedDocumentId: string): Promise<{ completedAt: Date | null } | null> {
  const scoped = getScopedDb(ctx);
  const letter = await scoped.generatedDocument.findFirst({ where: { id: generatedDocumentId }, select: { unfinalizedAt: true } });
  const links = await scoped.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId, ...(letter?.unfinalizedAt ? { createdAt: { gt: letter.unfinalizedAt } } : {}), envelope: { status: "COMPLETED", deletedAt: null } },
    select: { envelopeId: true },
  });
  if (links.length === 0) return null;
  // Scoped reads cannot include relations, so the completion days are read from the envelopes themselves.
  const envelopes = await scoped.esigningEnvelope.findMany({
    where: { id: { in: links.map((link) => link.envelopeId) } },
    select: { completedAt: true },
  });
  let completedAt: Date | null = null;
  for (const envelope of envelopes) {
    if (envelope.completedAt && (!completedAt || envelope.completedAt > completedAt)) completedAt = envelope.completedAt;
  }
  return { completedAt };
}
