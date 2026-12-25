import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import type { PlaceNotes } from "@/server/esigning/read-place-notes";
import { envelopeState } from "./envelope-state";

const KEY = "leftByBatch";
const DONE = "madeByBatch";

// How the batch leaves the envelope it makes. keep notes it after each thing that was put in, so that a server that stops leaves nothing that looks like somebody's change; complete notes that
// it is whole, with what e-signing has to know of its places. finished says that it was; untouched, whether one that was not is still so, or somebody changed it in e-signing since.
export function envelopeLeftByBatch(ctx: Ctx, envelopeId: string) {
  const db = getScopedDb(ctx);
  const note = async (): Promise<Record<string, unknown>> => {
    const row = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { metadata: true } });
    return isRecord(row?.metadata) ? row.metadata : {};
  };
  const write = async (more: Record<string, boolean>): Promise<void> => {
    await db.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT" }, data: { metadata: { [KEY]: await envelopeState(db, envelopeId), ...more } } });
  };
  return {
    keep: () => write({ [DONE]: false }),
    complete: (places: PlaceNotes) => write({ [DONE]: true, ...places }),
    finished: async (): Promise<boolean> => (await note())[DONE] === true,
    untouched: async (): Promise<boolean> => {
      const left = (await note())[KEY];
      // Without a note the server stopped right after the envelope was begun: only the batch knows its id.
      return left === undefined || left === (await envelopeState(db, envelopeId));
    },
  };
}
