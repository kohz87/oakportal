// What to say about the references that point to a section the document does not have (findDeadRefs), or "" when there are none.
export function deadRefsText(dead: readonly string[]): string {
  if (dead.length === 0) return "";
  return (dead.length === 1 ? "1 reference points" : dead.length + " references point") + " to a section this document does not have. Edit the marked text before finalising.";
}
