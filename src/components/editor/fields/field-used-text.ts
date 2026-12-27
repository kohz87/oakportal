import type { fieldPlaces } from "./field-places";
import { countNoun } from "@/lib/labels/count-noun";

// Where a field is used, in words.
export function fieldUsedText({ count, sections, turnsOn }: ReturnType<typeof fieldPlaces>): string {
  const list = (names: readonly string[]) => names.map((name) => "“" + name + "”").join(", ");
  const inWords = count === 0 ? "It stands nowhere in the text." : "It stands in " + countNoun(count, "place") + (sections.length > 0 ? ", in " + list(sections) : "") + ".";
  return inWords + (turnsOn.length > 0 ? " Its answer turns on " + list(turnsOn) + "." : "");
}
