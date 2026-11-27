import { ID_NUMBER_SHAPE } from "./id-number-shape";

// True when the text holds an NRIC/FIN-shaped number.
export function hasIdNumberText(text: string): boolean {
  return ID_NUMBER_SHAPE.test(text);
}
