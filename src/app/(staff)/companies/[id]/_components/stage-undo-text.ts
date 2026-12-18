// The toast after an Undo: the service's refusal (for example "someone else changed the stage") or the stage that was put back.
export function stageUndoText(failure: string | null, previousLabel: string, fromLabel: string): string {
  return failure ?? "Stage changed back to " + previousLabel + " (from " + fromLabel + ")";
}
