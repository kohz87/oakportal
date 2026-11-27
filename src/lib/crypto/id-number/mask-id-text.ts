import { ID_NUMBER_SHAPE } from "./id-number-shape";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";

// Shows every NRIC/FIN-shaped number in the text the way a contact's ID number is shown (S••••567A): the same maskIdNumber rule,
// built from the first character and the last four. Text with no such number is returned as it is, and a masked value
// is not matched again, so masking twice changes nothing. Display only: never save the result over a stored value.
export function maskIdText(text: string): string {
  return text.replace(new RegExp(ID_NUMBER_SHAPE.source, "gi"), (found) => maskIdNumber(idNumberPrefix(found), idNumberLast4(found), true) ?? "");
}
