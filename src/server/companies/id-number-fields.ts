import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";

export type IdNumberColumns = {
  idNumberEncrypted?: string | null;
  idNumberPrefix?: string | null;
  idNumberLast4?: string | null;
  idNumberHash?: string | null;
};

// Turns a plain ID number into the three stored columns. undefined leaves the columns alone; null clears them, and so does what has no digit at all ("-", "N/A"): it is no number.
export function idNumberFields(idNumber: string | null | undefined): IdNumberColumns {
  if (idNumber === undefined) return {};
  if (idNumber === null || !/\p{Nd}/u.test(idNumber)) return { idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null };
  return {
    idNumberEncrypted: encryptIdNumber(idNumber),
    idNumberPrefix: idNumberPrefix(idNumber),
    idNumberLast4: idNumberLast4(idNumber),
    idNumberHash: hashIdNumber(idNumber),
  };
}
