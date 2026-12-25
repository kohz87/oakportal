import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadCurrentSignings } from "@/server/generation/load-current-signings";

// The signing of a letter: a completed envelope that signed the text the letter has now, with the day it was completed (null when not recorded), or null when
// there is none: an envelope of an older text does not count (loadCurrentSignings). Reads only; the caller has checked permission.
export async function findCompletedSigning(ctx: Ctx, generatedDocumentId: string): Promise<{ completedAt: Date | null } | null> {
  const letter = await getScopedDb(ctx).generatedDocument.findFirst({ where: { id: generatedDocumentId }, select: { unfinalizedAt: true } });
  const signing = (await loadCurrentSignings(ctx, [{ id: generatedDocumentId, unfinalizedAt: letter?.unfinalizedAt ?? null }])).get(generatedDocumentId);
  return signing ? { completedAt: signing.completedAt } : null;
}
