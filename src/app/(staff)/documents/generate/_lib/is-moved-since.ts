// Whether somebody else changed what a document prints since its draft kept this trace of it (documentTrace): it prints something else, and not only for this person's own answers. A trace without both
// parts, from a draft of before or of an answer alone, says nothing.
export function isMovedSince(trace: string, now: string): boolean {
  const [[shown, causes], [shownNow, causesNow]] = [trace.split("."), now.split(".")];
  return causes !== undefined && shown !== shownNow && causes !== causesNow;
}
