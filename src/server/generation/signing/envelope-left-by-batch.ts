import { isRecord } from "@/lib/db/is-record";
import type { PlaceNotes } from "@/server/esigning/read-place-notes";
import { toInputJson } from "@/lib/db/to-input-json";
import { SIGNER_KEYS } from "@/server/esigning/anchors/keep-signer-keys";
import { PARTED_LINES } from "@/server/esigning/anchors/parted-lines";
import { envelopeState } from "./envelope-state";

const KEY = "leftByBatch";
const DONE = "madeByBatch";
const FOR = "forDocuments";

// How the batch leaves the envelope it makes. documentIds: the documents it is for, noted until it is whole; intended gives them. keep notes it after each thing that was put in, so that a server that stops leaves nothing that looks like somebody's change; complete notes that
// it is whole, with what e-signing has to know of its places. finished says that it was; untouched, whether one that was not is still so, or somebody changed it in e-signing since.
export function envelopeLeftByBatch(db: Parameters<typeof envelopeState>[0], envelopeId: string, documentIds: readonly string[] = []) {
  const note = async (): Promise<Record<string, unknown>> => {
    const row = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { metadata: true } });
    return isRecord(row?.metadata) ? row.metadata : {};
  };
  const write = async (more: Record<string, unknown>): Promise<void> => {
    const { [SIGNER_KEYS]: signerKeys, [PARTED_LINES]: parted, peopleBy } = await note();
    await db.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT" }, data: { metadata: toInputJson({ [KEY]: await envelopeState(db, envelopeId), ...(peopleBy === undefined ? {} : { peopleBy }), ...(parted === undefined ? {} : { [PARTED_LINES]: parted }), ...(signerKeys === undefined ? {} : { [SIGNER_KEYS]: signerKeys }), ...more }) } });
  };
  return {
    keep: () => write({ [DONE]: false, [FOR]: documentIds }),
    complete: (places: PlaceNotes) => write({ [DONE]: true, ...places }),
    finished: async (): Promise<boolean> => (await note())[DONE] === true,
    intended: async (): Promise<string[]> => {
      const ids = (await note())[FOR];
      return Array.isArray(ids) ? ids.filter((one): one is string => typeof one === "string") : [];
    },
    untouched: async (): Promise<boolean> => {
      const left = (await note())[KEY];
      // Without a note the server stopped right after the envelope was begun: only the batch knows its id.
      return left === undefined || left === (await envelopeState(db, envelopeId));
    },
  };
}
