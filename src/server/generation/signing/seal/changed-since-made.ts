import type { BatchDocument } from "../load-batch-company";

// What somebody else changed in a document of which the page has no seal, because nobody opened it there or it had a blank. What this person wrote in it last, they saw. name: the one the
// page lists it under.
export function changedSinceMade(one: Pick<BatchDocument, "title" | "changedByOther">, name: string | undefined): string[] {
  return [...(one.changedByOther ? ["the text"] : []), ...(name === undefined || name === one.title ? [] : ["its name"])];
}
