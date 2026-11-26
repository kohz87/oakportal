import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import type { Finding } from "../types";
import { idFinding } from "./id-finding";

// Checks one stored ID number against its source without printing either value. The stored ciphertext must decrypt to
// the normalised source value and the stored hash must match it. A blank expectation (a duplicate, R6) needs nothing stored.
export function checkIdNumber(
  table: string,
  id: string,
  sourceRaw: unknown,
  blankExpected: boolean,
  stored: { idNumberEncrypted: unknown; idNumberHash: unknown },
): Finding | null {
  const plain = sourceRaw === null || sourceRaw === undefined ? "" : normalizeIdNumber(String(sourceRaw).normalize("NFKC"));
  const storedEmpty = stored.idNumberEncrypted === null || stored.idNumberEncrypted === undefined;
  if (plain === "" || blankExpected) {
    if (storedEmpty) return null;
    return idFinding(table, id, "ID number stored where none is expected");
  }
  if (storedEmpty) return idFinding(table, id, "ID number is missing in the target");
  let matches = false;
  try {
    matches = decryptIdNumber(String(stored.idNumberEncrypted)) === plain && stored.idNumberHash === hashIdNumber(plain);
  } catch {
    matches = false;
  }
  return matches ? null : idFinding(table, id, "ID number does not match the source (values not shown)");
}
