import { describe, expect, it } from "vitest";
import { dropdownValueOfText } from "./dropdown-value-of-text";

const OPTIONS = [{ value: "SGD", label: "SGD - Singapore Dollar" }, { value: "USD", label: "USD - US Dollar" }, { value: "X", label: "Dup" }, { value: "Y", label: "Dup" }];

describe("dropdownValueOfText", () => {
  it("turns a wording into its stored value", () => {
    expect(dropdownValueOfText(OPTIONS, "SGD - Singapore Dollar")).toBe("SGD");
    expect(dropdownValueOfText(OPTIONS, " USD - US Dollar ")).toBe("USD");
  });
  it("keeps a stored value, the person's own text, and a wording two choices share", () => {
    expect(dropdownValueOfText(OPTIONS, "SGD")).toBe("SGD");
    expect(dropdownValueOfText(OPTIONS, "Made up town")).toBe("Made up town");
    expect(dropdownValueOfText(OPTIONS, "Dup")).toBe("Dup");
    expect(dropdownValueOfText(OPTIONS, "")).toBe("");
  });
});
