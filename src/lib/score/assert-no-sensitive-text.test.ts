import { describe, expect, it } from "vitest";
import { assertNoSensitiveText } from "./assert-no-sensitive-text";

describe("assertNoSensitiveText", () => {
  it.each([
    "NRIC_S1234567A.pdf",
    "S1234567A_passport.pdf",
    "JohnTanS1234567A.pdf",
    "S1234567A.pdf",
    "s1234567a-scan.png",
    "S 1234567 A.pdf",
    "id-S1234567-A.pdf",
  ])("refuses %s", (name) => {
    expect(() => assertNoSensitiveText(name)).toThrow();
  });

  it.each(["Invoice 2026.pdf", "UEN 201912345K.pdf", "T12345678A", "HL-0100.pdf", "Kopi Lane Holdings Pte. Ltd."])(
    "allows %s",
    (name) => {
      expect(() => assertNoSensitiveText(name)).not.toThrow();
    },
  );

  it("refuses a webhook secret", () => {
    expect(() => assertNoSensitiveText("whsec_abc")).toThrow();
  });
});
