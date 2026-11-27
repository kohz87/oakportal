import { describe, expect, it } from "vitest";
import { isIdNumberKey } from "./is-id-number-key";

describe("isIdNumberKey", () => {
  it("matches keys that name an ID number, in camelCase, snake_case and upper case", () => {
    for (const key of ["identificationNumber", "identification_number", "idNumber", "id_number", "IDNumber", "nric", "NRIC", "fin", "passport", "passportNumber", "passport_no", "foreignIdNo", "nricNumber", "id-number"]) {
      expect(isIdNumberKey(key), key).toBe(true);
    }
  });

  it("matches whole words only, never substrings, and skips keys that describe the number", () => {
    for (const key of ["validNumber", "bidNumber", "invoiceNumber", "uen", "finance", "finalNumber", "passportExpiry", "idNumberLast4", "idNumberMasked", "idNumberHash", "idNumberEncrypted", "id", "number", "name"]) {
      expect(isIdNumberKey(key), key).toBe(false);
    }
  });
});
