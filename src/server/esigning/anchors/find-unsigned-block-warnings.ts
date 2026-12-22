import type { Ctx } from "@/lib/ctx/types";
import { listUnassignedBlocks } from "./list-unassigned-blocks";

// One line for each document that would go out with a signature block nobody signs. It does not stop the send: the block may be for paper.
export async function findUnsignedBlockWarnings(ctx: Ctx, envelopeId: string): Promise<string[]> {
  const byDocument = new Map<string, { fileName: string; who: string[] }>();
  for (const { documentId, fileName, who, page } of await listUnassignedBlocks(ctx, envelopeId)) {
    const found = byDocument.get(documentId) ?? { fileName, who: [] };
    byDocument.set(documentId, { fileName, who: [...found.who, who + " (page " + page + ")"] });
  }
  return [...byDocument.values()].map(({ fileName, who }) => fileName + " has " + (who.length === 1 ? "a signature block" : who.length + " signature blocks") + " with no signature field: " + who.join("; ") + ". Choose who signs there on the Place fields step.");
}
