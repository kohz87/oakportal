import { fewNames } from "./few-names";

// Why a document has to be looked at again: what somebody else changed (documentView) and which document shows it, in one sentence.
export function movedMessage(what: readonly string[], document: string): string {
  const cause = what.length > 0 ? fewNames(what) : "something";
  return cause.charAt(0).toUpperCase() + cause.slice(1) + " changed just now, and " + document + " with it. Look at it again before you generate.";
}
