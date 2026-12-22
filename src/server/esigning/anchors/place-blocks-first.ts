import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { writeEnvelopeEvent } from "../write-envelope-event";
import { listUnassignedBlocks } from "./list-unassigned-blocks";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { placeAnchoredFields } from "./place-anchored-fields";

// The first step of Auto-place: boxes on the documents' own signature blocks. Says how many were placed, which documents have such blocks (no
// other placement is made on those) and who is left to assign.
export async function placeBlocksFirst(ctx: Ctx, envelope: { id: string; title: string }): Promise<{ count: number; documentIds: Set<string>; unassigned: string[] }> {
  const db = getScopedDb(ctx);
  const documentIds = new Set((await loadEnvelopeAnchors(db, envelope.id)).map((document) => document.documentId));
  if (documentIds.size === 0) return { count: 0, documentIds, unassigned: [] };
  const count = await db.$transaction(async (tx) => {
    const placed = (await placeAnchoredFields(tx, ctx, envelope.id)).length;
    if (placed > 0) {
      await writeAudit(tx, ctx, {
        action: "ESIGNING_FIELDS_AUTO_PLACED",
        resource: "esigning",
        resourceId: envelope.id,
        summary: "Placed " + countNoun(placed, "field") + " on the signature blocks of " + envelope.title,
      });
      await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", metadata: { change: "fields_auto", count: placed } });
    }
    return placed;
  });
  return { count, documentIds, unassigned: (await listUnassignedBlocks(ctx, envelope.id)).map((block) => block.who) };
}
