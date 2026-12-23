import type { ListForm } from "@/lib/templates/block-look/block-look-types";
import type { WordNumberLevel } from "./convert-types";

const NUMBERS: Readonly<Record<string, ListForm["numbers"]>> = { decimal: "decimal", lowerLetter: "lower-alpha", upperLetter: "upper-alpha", lowerRoman: "lower-roman", upperRoman: "upper-roman" };

// How Word writes the numbers of a list, as Oakportal does: "(a)", "i.", "1)". Null for one that has other words, the number of the list around it or another kind of number in it.
export function listFormOf({ format, text }: WordNumberLevel, level: number): ListForm | null {
  const around = ({ "%.": "stop", "%)": "close", "(%)": "both", "%": "none" } as const)[text.replace("%" + (level + 1), "%")];
  return Object.hasOwn(NUMBERS, format) && around ? { numbers: NUMBERS[format]!, around } : null;
}
