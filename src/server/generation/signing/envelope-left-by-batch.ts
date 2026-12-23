import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { envelopeState } from "./envelope-state";

const KEY = "leftByBatch";

// How the batch leaves the envelope it makes. keep notes it; untouched says whether the envelope is still so, or somebody changed it in e-signing since.
export function envelopeLeftByBatch(ctx: Ctx, envelopeId: string) {
  const db = getScopedDb(ctx);
  const keep = async (): Promise<string> => {
    const state = await envelopeState(db, envelopeId);
    await db.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT" }, data: { metadata: { [KEY]: state } } });
    return state;
  };
  const untouched = async (): Promise<boolean> => {
    const row = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { metadata: true } });
    return isRecord(row?.metadata) && row.metadata[KEY] === (await envelopeState(db, envelopeId));
  };
  return { keep, untouched };
}
