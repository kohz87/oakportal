import type { BulkGeneratedAction } from "@/server/generation/bulk-skip-reason";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";

const VERB: Record<BulkGeneratedAction | "discard", string> = {
  discard: "discarded",
  finalise: "finalised",
  archive: "archived",
  unarchive: "unarchived",
  delete: "deleted",
};

// The one-line summary of a bulk action: "3 archived, 1 skipped: already archived". Skips that share one reason name it; mixed reasons
// only count. Refusals are counted after them, and the details are in the result dialog. leftOut counts the ticked rows the action is not for.
export function bulkResultText(action: BulkGeneratedAction | "discard", outcomes: readonly BulkOutcome[], leftOut = 0): string {
  const done = outcomes.filter((row) => row.outcome === "done").length;
  const skipped = outcomes.filter((row) => row.outcome === "skipped");
  const refused = outcomes.filter((row) => row.outcome === "refused").length;
  let text = done + " " + VERB[action];
  if (skipped.length > 0) {
    const reasons = new Set(skipped.map((row) => row.reason));
    const [only] = [...reasons];
    text += ", " + skipped.length + " skipped" + (reasons.size === 1 && only ? ": " + only : "");
  }
  if (refused > 0) text += ", " + refused + " refused";
  if (leftOut > 0) text += ", " + leftOut + (action === "discard" ? " already made left as " + (leftOut === 1 ? "it is" : "they are") : " not generated yet left out");
  return text;
}
