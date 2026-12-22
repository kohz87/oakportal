import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { readStoredLive } from "./live/read-stored-live";

// A document whose batch item still lists missing placeholders cannot be finalised. A live document is asked itself: a blank in a section it has,
// or an ID number that could not be read when it was printed.
export async function assertNoMissingPlaceholders(ctx: Ctx, doc: { id: string; content: string; contentJson: unknown; liveState: unknown }): Promise<void> {
  const documentId = doc.id;
  const live = readStoredLive(doc);
  if (live) {
    const marked = (doc.content.match(/<span class="tpl-missing">/g) ?? []).length - findDeadRefs(doc.content).length;
    const blanks = Math.max(findBlanks(live).length, marked);
    if (blanks > 0) throw new ConflictError("Fill the " + countNoun(blanks, "blank") + " first, then finalise.");
    return;
  }
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { validationDiagnostics: true },
  });
  const diagnostics = item?.validationDiagnostics;
  const missing =
    diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics)
      ? (diagnostics as { missing?: unknown }).missing
      : null;
  if (Array.isArray(missing) && missing.length > 0) {
    throw new ConflictError("Some placeholders have no value yet (" + missing.length + "). Fill them in and generate again before finalising.");
  }
}
