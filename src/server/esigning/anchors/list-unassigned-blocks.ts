import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadKeysInDoubt } from "@/server/generation/signing/load-keys-in-doubt";
import { requirePermission } from "@/lib/permissions/require-permission";
import { anchorBox, type AnchorBox } from "./anchor-box";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { BOX_SELECT } from "./box-select";
import { openSignLines } from "./open-sign-lines";

export interface UnassignedBlock {
  /** The key all lines of the block start with. */
  key: string;
  documentId: string;
  fileName: string;
  /** Who the document says signs there: "ZZ Tan, Director", or only what they sign as. */
  who: string;
  /** The record the document has that person from (personRecordKey); null for nobody, and for a key that now means two people. */
  personKey: string | null;
  page: number;
  /** A box for each line that has none. */
  boxes: AnchorBox[];
}

// The signature blocks of an envelope's documents that no box stands on yet, for a person to assign. A block of somebody who signs elsewhere is one
// too: a second block for them may have come into the document since, and nothing else would say so.
export async function listUnassignedBlocks(ctx: Ctx, envelopeId: string): Promise<UnassignedBlock[]> {
  await requirePermission(ctx, "esigning", "read");
  const db = getScopedDb(ctx);
  const documents = await loadEnvelopeAnchors(db, envelopeId);
  if (documents.length === 0) return [];
  const placed = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, select: { documentId: true, ...BOX_SELECT } });
  const doubted = await Promise.all(documents.map(({ records }) => loadKeysInDoubt(db, records)));
  return documents.flatMap(({ documentId, fileName, anchors }, at) =>
    openSignLines(anchors, placed.filter((field) => field.documentId === documentId)).map(({ key, lines }): UnassignedBlock => {
      const { person, role, page } = lines[0]!;
      return { key, documentId, fileName, who: [person?.name ?? "", role].filter((part) => part !== "").join(", ") || "A signature block", personKey: person && !doubted[at]!.has(personRecordKey(person.key)) ? personRecordKey(person.key) : null, page, boxes: lines.map(anchorBox) };
    }),
  );
}
