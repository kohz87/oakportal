import { encryptText } from "../encrypt-text";
import { normalizeIdNumber } from "./normalize-id-number";

// Encrypts the normalized ID number (AES-256-GCM, v1 layout). The plain value is never stored.
export function encryptIdNumber(value: string): string {
  return encryptText(normalizeIdNumber(value));
}
