import type { ComposePick, ComposePiece, ComposeSource } from "./compose-types";

// The template and the part a pick names, or null when it names none.
export function findPiece(sources: readonly ComposeSource[], pick: Pick<ComposePick, "templateId" | "piece">): { source: ComposeSource; piece: ComposePiece } | null {
  const source = sources.find((one) => one.id === pick.templateId);
  const piece = source?.pieces.find((one) => one.index === pick.piece);
  return source && piece ? { source, piece } : null;
}
