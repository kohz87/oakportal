import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { effectiveEnvelopeStatus } from "@/server/esigning/effective-envelope-status";
import { batchEnvelopeId } from "./batch-envelope-id";
import { openEnvelopesOf } from "./open-envelopes-of";

const CLOSED = ["VOIDED", "DECLINED", "EXPIRED"];

// The envelope of one company's documents of a batch as it stands: the one that is there, or the id the next one gets when there is none yet or the last one is closed (discarded, voided, declined, lapsed, or
// signed before its documents were changed). Whoever asks at the same moment gets the same id, so there is never a second open one. Reads only; the caller has checked permission.
export async function currentBatchEnvelope(ctx: Ctx, input: { batchId: string; companyId: string; part?: readonly string[] }) {
  const db = getScopedDb(ctx);
  const isOver = async (envelopeId: string) => {
    const links = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { generatedDocumentId: true } });
    const open = await openEnvelopesOf(ctx, links.flatMap(({ generatedDocumentId }) => generatedDocumentId ?? []));
    return ![...open.values()].some((one) => one.envelopeId === envelopeId);
  };
  for (let round = 0; ; round += 1) {
    const envelopeId = batchEnvelopeId(ctx, input.batchId, input.companyId, input.part, round);
    const known = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { title: true, status: true, deletedAt: true, expiresAt: true } });
    if (!known) return { envelopeId, known: null };
    const isClosed = known.deletedAt !== null || CLOSED.includes(effectiveEnvelopeStatus(known, new Date())) || (known.status === "COMPLETED" && (await isOver(envelopeId)));
    if (!isClosed) return { envelopeId, known };
  }
}
