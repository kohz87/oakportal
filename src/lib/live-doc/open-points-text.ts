import { countNoun } from "@/lib/labels/count-noun";
import type { OpenPoints } from "./open-points";

// What is open in a document, as sentences; empty when it is complete.
export function openPointsText({ blanks, deadRefs, needs }: OpenPoints): string {
  return [...(blanks > 0 ? [countNoun(blanks, "blank") + " to fill in."] : []), ...(deadRefs > 0 ? [countNoun(deadRefs, "reference") + " to a section that is off."] : []), ...needs].join(" ");
}
