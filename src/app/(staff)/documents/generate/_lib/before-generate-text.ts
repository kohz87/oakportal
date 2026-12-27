import { countNoun } from "@/lib/labels/count-noun";
import type { DocumentState } from "./document-state";
import { stillOpenText } from "./still-open-text";

// The short count beside Back: what the documents still need (stillOpenText), or that they are complete.
export function beforeGenerateText(states: readonly DocumentState[]): string {
  const open = stillOpenText(states);
  if (open !== null) return (states.length === 1 ? "" : "Documents: ") + open;
  return states.length === 1 ? "The document is complete." : states.length === 2 ? "Both documents are complete." : "All " + countNoun(states.length, "document") + " are complete.";
}
