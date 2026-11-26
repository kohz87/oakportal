import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";

// What an ID number answer holds in storage: the mask for display and the encrypted value. Never the clear number.
export interface IdNumberValue {
  masked: string;
  encrypted: string;
}

export function buildIdNumberValue(clear: string): IdNumberValue {
  const masked = maskIdNumber(idNumberPrefix(clear), idNumberLast4(clear), true) ?? "••••";
  return { masked, encrypted: encryptIdNumber(clear) };
}
