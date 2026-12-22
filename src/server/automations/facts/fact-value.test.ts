import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { factValue } from "./fact-value";

describe("factValue: an ID number is kept only as its mask (property)", () => {
  it("never returns the encrypted half of a stored ID answer, even inside a repeating list", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 6, maxLength: 30 }), (cipher) => {
        const stored = [{ masked: "S••••567A", encrypted: "ENC:" + cipher }, { masked: "T••••123B", encrypted: "ENC:" + cipher + "x" }];
        const out = JSON.stringify(factValue(stored));
        expect(out).toContain("S••••567A");
        expect(out).not.toContain("ENC:");
      }),
    );
  });

  it("never keeps image data", () => {
    expect(factValue("data:image/png;base64,iVBORw0KGgoAAAA")).toBe("Provided");
    expect(factValue(["data:image/png;base64,iVBORw0KGgoAAAA"])).toEqual(["Provided"]);
  });

  it("masks whatever an ID field holds, not only NRIC shapes", () => {
    expect(factValue("K12345678", true)).not.toContain("1234567");
    expect(factValue("K12345678", true)).toContain("••••");
  });

  it("keeps a choice with Other text and nested picks, and the cells of a row, masked", () => {
    expect(factValue({ value: "other", detailText: "x" })).toEqual({ value: "other", detailText: "x" });
    expect(factValue(["opt_one", { value: "opt_two", children: ["opt_two_a"] }])).toEqual(["opt_one", { value: "opt_two", children: ["opt_two_a"] }]);
    const facts = JSON.stringify(
      factValue([{ fullName: "ZZ Tan", note: "S1234567A", passportNumber: "K12345678", idNumber: { masked: "S••••567A", encrypted: "ENC:zz" } }]),
    );
    expect(facts).toContain("ZZ Tan");
    for (const hidden of ["S1234567A", "K12345678", "ENC:", "encrypted"]) expect(facts).not.toContain(hidden);
    expect(JSON.stringify(factValue({ value: "other", detailText: "S1234567A" }))).not.toContain("S1234567A");
  });

  it("keeps a time answer and drops a shape it does not know", () => {
    expect(factValue({ time: "14:30", timezone: "Asia/Singapore" })).toEqual({ time: "14:30", timezone: "Asia/Singapore" });
    expect(factValue({ something: "ZZ" })).toBeNull();
  });
});
