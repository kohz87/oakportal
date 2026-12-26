import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { loadOpenPoints } from "./load-open-points";

// A document whose batch item still lists missing placeholders cannot be finalised. A live document is asked itself: a blank in a section it has,
// or an ID number that could not be read when it was printed.
export async function assertNoMissingPlaceholders(ctx: Ctx, doc: { id: string; liveState: unknown }): Promise<void> {
  const blanks = (await loadOpenPoints(ctx, [doc.id])).get(doc.id)?.blanks ?? 0;
  if (blanks === 0) return;
  if (doc.liveState !== null) throw new ConflictError("Fill the " + countNoun(blanks, "blank") + " first, then finalise.");
  throw new ConflictError("Some placeholders have no value yet (" + blanks + "). Fill them in and generate again before finalising.");
}
