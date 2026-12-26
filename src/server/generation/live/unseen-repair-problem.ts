import type { Ctx } from "@/lib/ctx/types";
import { readDraftLive } from "./read-draft-live";

// Why a draft may not be finalised before somebody opened and saved it, or null: it opens otherwise than its page was printed last (the dates or resolutions of an old template, put right). What is finalised is always
// a page somebody saw (as with ID numbers, assert-ids-in-full.ts), and nobody looks at a page that is put right on the way to the client.
export async function unseenRepairProblem(ctx: Ctx, doc: Parameters<typeof readDraftLive>[1] & { title: string }): Promise<string | null> {
  const { repaired } = await readDraftLive(ctx, doc);
  return repaired ? "Open " + doc.title + " first. Its template came from Word with a mistake in how it printed dates or resolutions. The draft opens with this put right: read it and save it, then finalise." : null;
}
