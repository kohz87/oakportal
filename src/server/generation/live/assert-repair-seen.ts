import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import type { loadLiveDocument } from "../load-live-document";
import { readDraftLive } from "./read-draft-live";

// A draft that opens otherwise than its page was printed last (the dates or resolutions of an old template, put right) cannot be finalised before somebody opened and saved it: what is finalised is always a page
// somebody saw (as with ID numbers, assert-ids-in-full.ts), and nobody looks at a page that is put right on the way to the client.
export async function assertRepairSeen(ctx: Ctx, doc: Awaited<ReturnType<typeof loadLiveDocument>>): Promise<void> {
  const { repaired } = await readDraftLive(ctx, doc);
  if (repaired) throw new ConflictError("Open " + doc.title + " first. Its template came from Word with a mistake in how it printed dates or resolutions. The draft opens with this put right: read it and save it, then finalise.");
}
