import { joinNames } from "@/lib/labels/join-names";

// Why a document has to be looked at again: what changed in the records (whatMoved) and which document shows it, in one sentence.
export function movedMessage(what: readonly string[], document: string): string {
  const cause = what.length > 0 ? "A record was changed just now (" + joinNames(what.slice(0, 3)) + (what.length > 3 ? " and " + (what.length - 3) + " more" : "") + ")" : "Something was changed just now";
  return cause + ", and " + document + " with it. Look at it again before you send.";
}
