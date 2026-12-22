import { ValidationError } from "@/lib/errors";
import type { ComposePick, ComposeSource } from "@/lib/templates/compose/compose-types";
import { findPiece } from "@/lib/templates/compose/find-piece";

// Refuses a pick the screen would not have offered, and gives the picks that make a new standard clause.
export function checkPicks<T extends ComposePick>(sources: readonly ComposeSource[], picks: readonly T[]): (T & { title: string })[] {
  return picks.flatMap((pick) => {
    const source = sources.find((one) => one.id === pick.templateId);
    if (source?.word) throw new ValidationError("“" + source.name + "” is a Word template. Convert it first.");
    const piece = findPiece(sources, pick)?.piece;
    if (!piece) throw new ValidationError("A picked section is no longer there. Reload the page and pick again.");
    if (piece.problem) throw new ValidationError("“" + piece.title + "” can't be picked. " + piece.problem);
    if (pick.mode === "own" || piece.clause !== null) return [];
    if (piece.shareProblem) throw new ValidationError("“" + piece.title + "” can't be made a standard clause. " + piece.shareProblem);
    return [{ ...pick, title: piece.title }];
  });
}
