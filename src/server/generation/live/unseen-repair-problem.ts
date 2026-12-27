import type { Ctx } from "@/lib/ctx/types";
import { effectiveDateChangeText } from "@/lib/live-doc/effective-date-change-text";
import { readDraftLive } from "./read-draft-live";

// Why a draft may not be finalised before somebody opened and saved it, or null: it opens otherwise than its page was printed last (the dates or resolutions of an old template, put right, or another effective date). What is finalised is always
// a page somebody saw (as with ID numbers, assert-ids-in-full.ts), and nobody looks at a page that is put right on the way to the client.
export async function unseenRepairProblem(ctx: Ctx, doc: Parameters<typeof readDraftLive>[1] & { title: string }, known?: Parameters<typeof readDraftLive>[2]): Promise<string | null> {
  const { mended, date } = await readDraftLive(ctx, doc, known);
  if (!mended && !date) return null;
  const old = "Its template came from Word with a mistake in how it printed dates or resolutions. The draft opens with this put right";
  return "Open " + doc.title + " first. " + (date ? (mended ? old + ". " : "") + effectiveDateChangeText(date) + " Read it and save it, then finalise." : old + ": read it and save it, then finalise.");
}
