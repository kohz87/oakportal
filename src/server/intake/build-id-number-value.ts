import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";

export interface IdNumberFieldValue {
  masked: string;
  encrypted: string;
}

// The stored form of an ID number in a proposal: the mask for display and the encrypted payload for the applier.
// The clear number is never kept.
export function buildIdNumberValue(idNumber: string): IdNumberFieldValue {
  const masked = maskIdNumber(idNumberPrefix(idNumber), idNumberLast4(idNumber), true) ?? "••••";
  return { masked, encrypted: encryptIdNumber(idNumber) };
}
