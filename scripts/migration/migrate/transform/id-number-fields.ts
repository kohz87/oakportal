import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";

export interface IdNumberFields {
  idNumberEncrypted: string | null;
  idNumberPrefix: string | null;
  idNumberLast4: string | null;
  idNumberHash: string | null;
}

// Turns an Oakcloud plain ID number into the Oakportal stored form: encrypted, masked parts and the keyed hash.
// Oakcloud keeps dashes and spaces and applies NFKC, so the value is normalised the way Oakportal does before use.
export function idNumberFields(raw: unknown): IdNumberFields {
  const empty: IdNumberFields = { idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null };
  if (raw === null || raw === undefined) return empty;
  const nfkc = String(raw).normalize("NFKC");
  if (normalizeIdNumber(nfkc) === "") return empty;
  return {
    idNumberEncrypted: encryptIdNumber(nfkc),
    idNumberPrefix: idNumberPrefix(nfkc),
    idNumberLast4: idNumberLast4(nfkc),
    idNumberHash: hashIdNumber(nfkc),
  };
}
