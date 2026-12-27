import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";

// A sign that stands in the place of digits: "S****567D", "SXXXX567D".
const MASK = /[*•●∙·…×_?#]|X{3}/i;

export type IdNumberColumns = {
  idNumberEncrypted?: string | null;
  idNumberPrefix?: string | null;
  idNumberLast4?: string | null;
  idNumberHash?: string | null;
};

// Turns a plain ID number into the three stored columns. undefined leaves the columns alone; null clears them, and so does what has no digit at all ("-", "N/A") and what is masked: neither is a number.
export function idNumberFields(idNumber: string | null | undefined): IdNumberColumns {
  if (idNumber === undefined) return {};
  if (idNumber === null || !/\p{Nd}/u.test(idNumber) || MASK.test(idNumber.replace(/[\s-]+/g, ""))) return { idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null };
  return {
    idNumberEncrypted: encryptIdNumber(idNumber),
    idNumberPrefix: idNumberPrefix(idNumber),
    idNumberLast4: idNumberLast4(idNumber),
    idNumberHash: hashIdNumber(idNumber),
  };
}
