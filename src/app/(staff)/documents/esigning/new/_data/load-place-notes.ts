import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readPlaceNotes, type PlaceNotes } from "@/server/esigning/read-place-notes";

// What a draft that was made ready elsewhere says of its places to sign, for the page that has loaded it.
export async function loadPlaceNotes(ctx: Ctx, envelopeId: string): Promise<PlaceNotes> {
  const db = getScopedDb(ctx);
  const [envelope, boxes] = await Promise.all([db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { metadata: true } }), db.esigningDocumentFieldDefinition.count({ where: { envelopeId } })]);
  return readPlaceNotes(envelope?.metadata, boxes);
}
