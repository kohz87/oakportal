import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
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
  return documents.flatMap(({ documentId, fileName, anchors }) =>
    openSignLines(anchors, placed.filter((field) => field.documentId === documentId)).map(({ key, lines }): UnassignedBlock => {
      const { person, role, page } = lines[0]!;
      return { key, documentId, fileName, who: [person?.name ?? "", role].filter((part) => part !== "").join(", ") || "A signature block", page, boxes: lines.map(anchorBox) };
    }),
  );
}
