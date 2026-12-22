import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { DOCUMENT_REFRESHED } from "./document-refreshed";

// One line for each document that was changed and finalised again after a person had placed boxes on it: the text may have moved from under
// them. The line goes once those boxes are moved or removed (setEnvelopeFields keeps the date of a box that did not change).
export async function findMovedPageWarnings(ctx: Ctx, envelopeId: string): Promise<string[]> {
  const db = getScopedDb(ctx);
  const events = await db.esigningEnvelopeEvent.findMany({
    where: { envelopeId, action: "CORRECTED", metadata: { path: ["change"], equals: DOCUMENT_REFRESHED } },
    select: { createdAt: true, metadata: true },
    orderBy: { createdAt: "asc" },
  });
  if (events.length === 0) return [];
  // The last time each document was changed.
  const changed = new Map(events.map((event) => [(event.metadata as { envelopeDocumentId?: string } | null)?.envelopeDocumentId, event.createdAt]));
  const documents = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { id: true, fileName: true }, orderBy: { sortOrder: "asc" } });
  const fields = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, anchorKey: null }, select: { documentId: true, createdAt: true } });
  return documents.flatMap((document) => {
    const at = changed.get(document.id);
    const count = at ? fields.filter((field) => field.documentId === document.id && field.createdAt < at).length : 0;
    return count === 0 ? [] : [document.fileName + " was changed and finalised again. Check the " + countNoun(count, "field") + " you placed on it yourself: the text may have moved."];
  });
}
