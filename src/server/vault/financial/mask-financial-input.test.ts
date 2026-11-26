import { describe, expect, it } from "vitest";
import { maskFinancialInput } from "./mask-financial-input";

describe("maskFinancialInput", () => {
  it("masks NRIC and FIN numbers in the text and in the note", () => {
    const masked = maskFinancialInput("Bill to S1234567D, Mei Ling Tan", "Ref G7654321K");
    expect(masked.text).toBe("Bill to [ID], Mei Ling Tan");
    expect(masked.note).toBe("Ref [ID]");
  });

  it("masks an ID number that text extraction split with spaces or a dash, or glued to a word", () => {
    const masked = maskFinancialInput("Attn S 1234567 D and T7654321-Z, NRICS1234567D", null);
    expect(masked.text).toBe("Attn [ID] and [ID], NRIC[ID]");
  });

  it("keeps an ordinary note as it is and drops nothing when there is no note", () => {
    expect(maskFinancialInput("Total 10.00", null)).toEqual({ text: "Total 10.00", note: null });
  });
});
