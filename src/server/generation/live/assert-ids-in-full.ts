import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { findMaskedIds } from "@/lib/live-doc/find-masked-ids";
import { mayPrintFullIds } from "../id-numbers/may-print-full-ids";
import { loadLiveDocument } from "../load-live-document";
import { loadTypedIds } from "./load-typed-ids";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

// A live document whose page shows dots for an ID number cannot be finalised. For a person who may print the numbers the page is printed again
// first, and they are asked to read it: what is finalised is always a page somebody saw. Everyone else is told whom to ask. A number no record
// holds in full has to be typed.
export async function assertIdsInFull(ctx: Ctx, doc: Awaited<ReturnType<typeof loadLiveDocument>>): Promise<void> {
  const live = readStoredLive(doc);
  if (!live || findMaskedIds(live, doc.content).length === 0) return;
  if (!(await mayPrintFullIds(ctx))) {
    throw new ConflictError("An ID number in this document shows dots, because whoever saved it may not read company records. Ask somebody who may to finalise it.");
  }
  await writeLiveDocument(ctx, { doc, before: live, after: live, typedIds: await loadTypedIds(getScopedDb(ctx), doc.id), reason: "refreshed" });
  const again = await loadLiveDocument(ctx, doc.id);
  if (findMaskedIds(live, again.content).length > 0) throw new ConflictError("The company record holds only part of an ID number, so this document shows dots for it. Type the whole number in the document, then finalise.");
  throw new ConflictError("The ID numbers in this document showed dots. It now prints them in full. Read it, then finalise.");
}
