import { decryptText } from "../decrypt-text";

// Returns the normalized ID number. Only revealIdNumber may return it to a caller.
export function decryptIdNumber(payload: string): string {
  return decryptText(payload);
}
