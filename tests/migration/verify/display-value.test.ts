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

  it("shows numbers and booleans, and empty values as null", () => {
    expect(displayValue("paidUpCapitalCents", BigInt(500000))).toBe("500000");
    expect(displayValue("count", 3)).toBe("3");
    expect(displayValue("active", false)).toBe("false");
    expect(displayValue("name", null)).toBeNull();
    expect(displayValue("name", undefined)).toBeNull();
  });

  it("never prints text, dates or JSON content (S6)", () => {
    const shown = [
      displayValue("name", "Mei Ling Tan"),
      displayValue("email", "mei.ling@example.test"),
      displayValue("note", "NRIC S8812345D on file"),
      displayValue("dateOfBirth", new Date("1988-01-02T00:00:00Z")),
      displayValue("extractedFields", { holder: "Mei Ling Tan", number: "S8812345D" }),
    ].join(" ");
    expect(shown).not.toMatch(/Mei|example|S8812345D|1988/);
  });

  it("shows text only as length and tag, so equal and different values can be told apart", () => {
    const a = displayValue("name", "Kopi Lane Holdings");
    expect(a).toMatch(/^\[text, 18 chars, tag [0-9a-f]{10}\]$/);
    expect(displayValue("name", "Kopi Lane Holdings")).toBe(a);
    expect(displayValue("name", "Kopi Lane Holdings!")).not.toBe(a);
  });

  it("shows JSON only as differs plus a tag, whatever the key order", () => {
    const shown = displayValue("after", { b: 1, a: [1, 2] });
    expect(shown).toMatch(/^\[json differs, tag [0-9a-f]{10}\]$/);
    expect(displayValue("after", { a: [1, 2], b: 1 })).toBe(shown);
  });

  it("recognises secret field names", () => {
    expect(isSecretField("idNumberLast4")).toBe(true);
    expect(isSecretField("companyId")).toBe(false);
  });
});
