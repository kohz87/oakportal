import { ID_NUMBER_SHAPE, PASSPORT_LABELLED_SHAPE } from "./id-number-shape";

// True when the text holds an NRIC/FIN-shaped number or a number after a passport label (so a display of it would be masked).
export function hasIdNumberText(text: string): boolean {
  if (ID_NUMBER_SHAPE.test(text)) return true;
  const labelled = PASSPORT_LABELLED_SHAPE.exec(text);
  return labelled !== null && /\d/.test(labelled[2] ?? "") && !labelled[2]!.includes("•");
}
