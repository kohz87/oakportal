import { encryptIdNumber } from "../../../src/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "../../../src/lib/crypto/id-number/hash-id-number";
import { idNumberLast4 } from "../../../src/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "../../../src/lib/crypto/id-number/id-number-prefix";
import type { ContactSeed } from "./contacts-data";

// A made-up ID number as a contact or an officer stores it.
export function idNumberFields({ idType, idNumber }: Pick<ContactSeed, "idType" | "idNumber">) {
  return {
    identificationType: idType,
    idNumberEncrypted: encryptIdNumber(idNumber),
    idNumberPrefix: idNumberPrefix(idNumber),
    idNumberLast4: idNumberLast4(idNumber),
    idNumberHash: hashIdNumber(idNumber),
  };
}
