import type { WordComparison } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { untestedText } from "./untested-text";

// Whether both templates print the same words, in one line. Conditions that were not tested are never passed off as the same.
export function wordsTitle(words: WordComparison): string {
  if (!words.ran) return "The words could not be compared";
  if (!words.same) return "The words differ";
  return untestedText(words) ?? "Both print the same words";
}
