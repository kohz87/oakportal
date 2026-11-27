import { describe, expect, it } from "vitest";
import { shortCompanyName } from "./short-company-name";

describe("shortCompanyName", () => {
  it("drops the standard suffixes", () => {
    expect(shortCompanyName("Kopi Lane Holdings Pte. Ltd.")).toBe("Kopi Lane Holdings");
    expect(shortCompanyName("Harbourline Logistics Pte Ltd")).toBe("Harbourline Logistics");
    expect(shortCompanyName("Saffron & Sage Private Limited")).toBe("Saffron & Sage");
    expect(shortCompanyName("Merlion Trading LLP")).toBe("Merlion Trading");
    expect(shortCompanyName("Orchid Works Sdn. Bhd.")).toBe("Orchid Works");
  });

  it("keeps names without a suffix and names that are only a suffix", () => {
    expect(shortCompanyName("Oaktree Solutions")).toBe("Oaktree Solutions");
    expect(shortCompanyName("Ltd")).toBe("Ltd");
    expect(shortCompanyName("Limited Edition Books")).toBe("Limited Edition Books");
  });
});
