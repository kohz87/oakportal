import { endSentence } from "@/lib/labels/end-sentence";
import { changedName } from "./changed-name";
import { fewNames } from "./few-names";

// Why documents have to be looked at again: what somebody else changed (documentView) and which documents show it, in two short sentences.
export function movedMessage(what: readonly string[], ...documents: readonly string[]): string {
  const cause = what.length > 0 ? fewNames(what.map(changedName)) : "something";
  return endSentence(cause.charAt(0).toUpperCase() + cause.slice(1) + " changed in " + fewNames(documents)) + " Look at " + (documents.length === 1 ? "it" : "them") + " again before you generate.";
}
