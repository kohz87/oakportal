import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";

// Masks a whole value that is known to be an ID number (it sits under an ID number key, or after a passport label), whatever
// its shape: S••••567A, or the bare mask for a short number. A value that is already masked, or empty, is returned as it is.
export function maskIdValue(value: string): string {
  const trimmed = value.trim();
  // Only a value that already has the shape of a mask is left alone. A bullet somewhere else in a real number must not let it through.
  if (trimmed === "" || /^[^•]?••••[^•]{0,4}$/.test(trimmed)) return value;
  return maskIdNumber(idNumberPrefix(trimmed), idNumberLast4(trimmed), true) ?? "";
}
