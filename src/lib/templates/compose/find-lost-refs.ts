import type { ComposePick, ComposeSource } from "./compose-types";
import { findPiece } from "./find-piece";

// The references in the picked parts whose section is not picked, in words: they stay in the text as marked blanks.
export function findLostRefs(sources: readonly ComposeSource[], picks: readonly ComposePick[]): string[] {
  return picks.flatMap((pick) => {
    const piece = findPiece(sources, pick)?.piece;
    const lost = (piece?.refs ?? []).filter((ref) => !picks.some((other) => other.templateId === pick.templateId && other.piece === ref.index));
    return lost.map((ref) => "“" + piece!.title + "” refers to " + (ref.index === null ? ref.title : "“" + ref.title + "”, which is not picked") + ".");
  });
}
