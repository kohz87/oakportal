import { nearestLetterSize } from "@/lib/templates/letter/nearest-letter-size";

// A size a person typed ("10,5", "11 pt"), brought to the nearest one text can have; null when it is no number.
export function readTypedSize(typed: string): number | null {
  const found = /^\s*(\d+(?:[.,]\d+)?)\s*(?:pt)?\s*$/i.exec(typed);
  return found ? nearestLetterSize(Number(found[1]!.replace(",", "."))) : null;
}
