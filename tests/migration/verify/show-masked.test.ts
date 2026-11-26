import { describe, expect, it } from "vitest";
import { compareFields } from "../../../scripts/migration/verify/compare/compare-fields";
import { displayValue } from "../../../scripts/migration/verify/compare/display-value";
import { maskShownText } from "../../../scripts/migration/verify/compare/mask-shown-text";
import { splitVerifyArgs } from "../../../scripts/migration/verify/cli/split-verify-args";

describe("maskShownText", () => {
  it("masks ID-number shapes to S****567A style", () => {
    expect(maskShownText("NRIC S1234567A on file")).toBe("NRIC S****567A on file");
    expect(maskShownText("g7654321k and T0123456Z")).toBe("g****321k and T****456Z");
  });

  it("masks emails to first letter plus domain", () => {
    expect(maskShownText("mei.ling@kopilane.example.test")).toBe("m***@kopilane.example.test");
    expect(maskShownText("a@b.co, jo@harbourline.test")).toBe("a***@b.co, j***@harbourline.test");
  });

  it("masks an ID number inside an email address", () => {
    expect(maskShownText("S1234567A@harbourline.test")).toBe("S***@harbourline.test");
  });

  it("shows other text and cuts it to 120 characters", () => {
    expect(maskShownText("Kopi Lane Holdings")).toBe("Kopi Lane Holdings");
    const long = maskShownText("x".repeat(300));
    expect(long).toBe("x".repeat(120) + "...");
  });

  it("masks before cutting, so a cut never leaves part of an ID number", () => {
    const shown = maskShownText("a".repeat(110) + " S1234567A");
    expect(shown).not.toMatch(/1234/);
  });
});

describe("displayValue with showMasked", () => {
  it("is off by default", () => {
    expect(displayValue("name", "Kopi Lane Holdings")).toMatch(/^\[text, 18 chars/);
    expect(displayValue("name", "Kopi Lane Holdings", false)).toMatch(/^\[text/);
  });

  it("shows text, dates and JSON with masking", () => {
    expect(displayValue("name", "Kopi Lane Holdings", true)).toBe("Kopi Lane Holdings");
    expect(displayValue("note", "NRIC S8812345D", true)).toBe("NRIC S****345D");
    expect(displayValue("dob", new Date("1988-01-02T00:00:00Z"), true)).toBe("1988-01-02T00:00:00.000Z");
    const json = displayValue("after", { holder: "Mei Ling Tan", number: "S8812345D" }, true) ?? "";
    expect(json).toContain("Mei Ling Tan");
    expect(json).not.toContain("S8812345D");
  });

  it("never shows secret, hash or ciphertext fields", () => {
    for (const field of ["identificationNumber", "idNumberHash", "idNumberEncrypted", "publicTokenHash", "passwordHash", "apiSecret"]) {
      expect(displayValue(field, "S1234567D", true)).toBe("[masked]");
    }
  });
});

describe("compareFields with showMasked", () => {
  const input = {
    table: "Contact",
    id: "ct_1",
    sources: {},
    presenceOnly: new Set<string>(),
    ignore: new Set<string>(),
    expected: { email: "mei.ling@kopilane.example.test", name: "Mei Ling Tan" },
    source: { email: "mei.ling@kopilane.example.test", name: "Mei Ling Tan" },
    target: { email: "mei.lin@kopilane.example.test", name: "Mei Ling Tan" },
  };

  it("shows a masked mismatch when asked and a tag otherwise", () => {
    const shown = compareFields({ ...input, showMasked: true });
    expect(shown).toHaveLength(1);
    expect(shown[0].source).toBe("m***@kopilane.example.test");
    expect(compareFields(input)[0].source).toMatch(/^\[text, \d+ chars, tag /);
  });
});

describe("splitVerifyArgs", () => {
  it("takes --show-masked out and leaves the rest", () => {
    expect(splitVerifyArgs(["--workspace-slug", "a1", "--show-masked"])).toEqual({ showMasked: true, rest: ["--workspace-slug", "a1"] });
    expect(splitVerifyArgs(["--workspace-slug", "a1"])).toEqual({ showMasked: false, rest: ["--workspace-slug", "a1"] });
  });
});
