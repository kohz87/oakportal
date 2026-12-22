import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { requirePermission } from "@/lib/permissions/require-permission";
import { anchorBox, type AnchorBox } from "./anchor-box";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { loadSignerMatches } from "./load-signer-matches";

export interface UnassignedBlock {
  /** The key all lines of the block start with. */
  key: string;
  documentId: string;
  fileName: string;
  /** Who the document says signs there: "ZZ Tan, Director", or only what they sign as. */
  who: string;
  page: number;
  boxes: AnchorBox[];
}

// The signature blocks of an envelope's documents that no signer matches and no box stands on yet, for a person to assign.
export async function listUnassignedBlocks(ctx: Ctx, envelopeId: string): Promise<UnassignedBlock[]> {
  await requirePermission(ctx, "esigning", "read");
  const db = getScopedDb(ctx);
  const documents = await loadEnvelopeAnchors(db, envelopeId);
  if (documents.length === 0) return [];
  const placed = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, anchorKey: { not: null } }, select: { documentId: true, anchorKey: true } });
  const blockOf = (anchorKey: string) => anchorKey.slice(0, anchorKey.lastIndexOf("|"));
  const taken = new Set(placed.map((field) => field.documentId + "|" + blockOf(field.anchorKey!)));
  const blocks: UnassignedBlock[] = [];
  for (const { documentId, fileName, anchors } of documents) {
    const signerOf = await loadSignerMatches(db, envelopeId, anchors);
    const lines = new Map<string, SignAnchor[]>();
    for (const anchor of anchors) lines.set(blockOf(anchor.key), [...(lines.get(blockOf(anchor.key)) ?? []), anchor]);
    for (const [key, own] of lines) {
      const first = own[0]!;
      if (taken.has(documentId + "|" + key) || (first.person && signerOf.has(personRecordKey(first.person.key)))) continue;
      const who = [first.person?.name ?? "", first.role].filter((part) => part !== "").join(", ") || "A signature block";
      blocks.push({ key, documentId, fileName, who, page: first.page, boxes: own.map(anchorBox) });
    }
  }
  return blocks;
}
