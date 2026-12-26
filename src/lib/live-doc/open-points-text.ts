import { countNoun } from "@/lib/labels/count-noun";
import type { OpenPoints } from "./open-points";

// What is open in a document, as sentences, what stops it first; empty when it is complete.
export function openPointsText({ blanks, deadRefs, needs, stops = [] }: OpenPoints): string {
  return [...stops, ...(blanks > 0 ? [countNoun(blanks, "blank") + " to fill in."] : []), ...(deadRefs > 0 ? [countNoun(deadRefs, "reference") + " to a section that is off."] : []), ...needs].join(" ");
}
