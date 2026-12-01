import { codeLabel } from "./code-label";
import { CODE_LABELS } from "./code-label-map";

// A code as words inside a sentence: the wording in the map as it is, otherwise lower case ("registered office"), keeping
// capital-letter words such as ECI.
export function codeInSentence(code: string): string {
  return CODE_LABELS[code] ?? codeLabel(code).split(" ").map((word) => (/^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase())).join(" ");
}
