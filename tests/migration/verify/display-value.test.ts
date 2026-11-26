import { describe, expect, it } from "vitest";
import { displayValue } from "../../../scripts/migration/verify/compare/display-value";
import { isSecretField } from "../../../scripts/migration/verify/expected/is-secret-field";

describe("displayValue", () => {
  it("masks ID numbers, hashes, ciphertext and tokens", () => {
    expect(displayValue("identificationNumber", "S1234567D")).toBe("[masked]");
    expect(displayValue("idNumberHash", "abc")).toBe("[masked]");
    expect(displayValue("idNumberEncrypted", "v1:x")).toBe("[masked]");
    expect(displayValue("publicTokenHash", "abc")).toBe("[masked]");
    expect(displayValue("passwordHash", "$2b$")).toBe("[masked]");
  });

  it("shows ordinary values as text and empty values as null", () => {
    expect(displayValue("name", "Kopi Lane Holdings")).toBe("Kopi Lane Holdings");
    expect(displayValue("paidUpCapitalCents", BigInt(500000))).toBe("500000");
    expect(displayValue("name", null)).toBeNull();
    expect(displayValue("name", undefined)).toBeNull();
  });

  it("cuts long text", () => {
    const shown = displayValue("notes", "x".repeat(500));
    expect(shown?.length).toBe(203);
    expect(shown?.endsWith("...")).toBe(true);
  });

  it("recognises secret field names", () => {
    expect(isSecretField("idNumberLast4")).toBe(true);
    expect(isSecretField("companyId")).toBe(false);
  });
});
