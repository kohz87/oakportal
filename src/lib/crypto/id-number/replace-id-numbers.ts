import { ID_NUMBER_SHAPE, PASSPORT_LABELLED_SHAPE } from "./id-number-shape";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";
import { maskIdValue } from "./mask-id-value";

// Masks every NRIC/FIN-shaped number in the text, and every number after a passport label, and tells onMatch each original
// with the mask that replaced it, in reading order. maskIdText is this without the callback; keepStoredWhenMasked uses the pairs
// to put an original back.
export function replaceIdNumbers(text: string, onMatch?: (original: string, masked: string) => void): string {
  const nric = text.replace(new RegExp(ID_NUMBER_SHAPE.source, "gi"), (found) => {
    const masked = maskIdNumber(idNumberPrefix(found), idNumberLast4(found), true) ?? "";
    onMatch?.(found, masked);
    return masked;
  });
  return nric.replace(new RegExp(PASSPORT_LABELLED_SHAPE.source, "gi"), (match: string, label: string, token: string) => {
    if (!/\d/.test(token)) return match;
    const masked = maskIdValue(token);
    onMatch?.(token, masked);
    return label + masked;
  });
}
