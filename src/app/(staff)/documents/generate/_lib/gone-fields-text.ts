import { gapText } from "@/lib/live-doc/gap-text";
import type { GoneField } from "@/lib/live-doc/write-out-gone-fields";

// What the page says about questions of the library or the template that are not asked any more while somebody's own words around them stay, one sentence or two for each question.
export function goneFieldsText(gone: readonly GoneField[]): string[] {
  const texts = gone.map(({ label, value }) => "“" + label + "” is not asked any more, because its section was changed in Setup. What you wrote stays. " + (value === "" ? "Where the answer stood, the text says “" + gapText(label) + "”: write there what belongs." : "Its answer, “" + value + "”, stands in the text as plain words now."));
  return [...new Set(texts)];
}
