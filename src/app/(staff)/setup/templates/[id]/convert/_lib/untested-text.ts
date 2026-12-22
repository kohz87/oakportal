import { countNoun } from "@/lib/labels/count-noun";
import type { WordComparison } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// "3 conditions were not tested", or null when all were.
export function untestedText({ untested }: Pick<WordComparison, "untested">): string | null {
  return untested > 0 ? countNoun(untested, "condition") + (untested === 1 ? " was" : " were") + " not tested" : null;
}
