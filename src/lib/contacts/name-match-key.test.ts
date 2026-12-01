import { describe, expect, it } from "vitest";
import { nameMatchKey } from "./name-match-key";

describe("nameMatchKey", () => {
  it("ignores case, spacing and punctuation", () => {
    expect(nameMatchKey("Tan  Wei-Ming")).toBe(nameMatchKey("tan wei ming"));
    expect(nameMatchKey("Mei Ling")).toBe(nameMatchKey("MeiLing"));
    expect(nameMatchKey("José O'Neil")).toBe(nameMatchKey("Jose ONeil"));
  });
  it("ignores company endings and a bracketed tag", () => {
    const keys = ["Kopi Lane Pte. Ltd.", "KOPI LANE PTE LTD", "Kopi Lane Pte Ltd (ACRA)", "Kopi-Lane Private Limited", "Kopi Lane"].map(nameMatchKey);
    expect(new Set(keys).size).toBe(1);
  });
  it("keeps different names apart", () => {
    expect(nameMatchKey("Kopi Lane Pte Ltd")).not.toBe(nameMatchKey("Kopi Lanes Pte Ltd"));
    expect(nameMatchKey("Tan Wei Ming")).not.toBe(nameMatchKey("Tan Wei Ning"));
  });
  it("never reduces a name to nothing but its ending", () => {
    expect(nameMatchKey("Company")).toBe("company");
    expect(nameMatchKey("Pte Ltd")).toBe("pte");
  });
  it("gives an empty key for a blank name", () => {
    expect(nameMatchKey("")).toBe("");
    expect(nameMatchKey(null)).toBe("");
    expect(nameMatchKey("(ACRA)")).toBe("");
  });
});
